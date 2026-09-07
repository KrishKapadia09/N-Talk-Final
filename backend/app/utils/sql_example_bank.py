# PASTE OVER: backend\app\utils\sql_example_bank.py
"""
LAYER 15 — cross-session semantic example bank.

Stores every SUCCESSFUL (question -> SQL) pair permanently in the
`sql_examples` table (see app/models/sql_example.py), embedded, so
future questions from ANY session/user can retrieve similar past
queries as few-shot context. Separate from sql_memory.py, which is
same-session follow-up only and cleared per conversation.

Two sources:
  - 'auto'  — recorded automatically after a successful generation.
  - 'admin' — curated by an admin via /admin/sql-examples/curated,
              always pinned, always surfaced regardless of similarity.

Answer text (generated SQL) lives with the question in the same row,
so DB, not app.log, is the source of truth fine-tune data pull from.
"""
from typing import Any, Dict, List, Optional
import logging

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.sql_example import SQLExample, EMBEDDING_DIM
from app.services.document_service import EmbeddingService

logger = logging.getLogger(__name__)

TOP_K = 3
MIN_SIMILARITY = 0.55
MAX_QUESTION_CHARS = 500

_embedder = EmbeddingService()


async def retrieve_examples(db_session: AsyncSession, user_query: str, database_master_id: Optional[str]) -> str:
    """Return a formatted few-shot hint block, scoped to a single database.
    Pinned/admin examples for that database are always included first (no
    similarity gate); remaining slots filled from that database's semantic
    (auto) bank. "" if nothing to show, on error, or if no database_master_id
    is given (never falls back to the global bank)."""
    if not user_query or not user_query.strip() or not database_master_id:
        return ""

    pinned_stmt = (
        select(SQLExample.question, SQLExample.sql)
        .where(SQLExample.pinned.is_(True), SQLExample.database_master_id == database_master_id)
        .limit(TOP_K)
    )
    pinned_rows = (await db_session.execute(pinned_stmt)).fetchall()

    query_embedding = await _embedder.generate_embedding(user_query[:MAX_QUESTION_CHARS])
    semantic_rows = []
    remaining_slots = max(0, TOP_K - len(pinned_rows))
    if query_embedding and remaining_slots:
        stmt = (
            select(
                SQLExample.id,
                SQLExample.question,
                SQLExample.sql,
                (1 - SQLExample.embedding.cosine_distance(query_embedding)).label("similarity"),
            )
            .where(
                SQLExample.pinned.is_(False),
                SQLExample.database_master_id == database_master_id,
            )
            .order_by(SQLExample.embedding.cosine_distance(query_embedding))
            .limit(remaining_slots)
        )
        rows = (await db_session.execute(stmt)).fetchall()
        semantic_rows = [r for r in rows if r.similarity is not None and r.similarity >= MIN_SIMILARITY]
        if semantic_rows:
            matched_ids = [r.id for r in semantic_rows]
            await db_session.execute(
                SQLExample.__table__.update()
                .where(SQLExample.id.in_(matched_ids))
                .values(usage_count=SQLExample.usage_count + 1)
            )
            await db_session.commit()

    if not pinned_rows and not semantic_rows:
        return ""

    lines = ["Similar past questions and their correct SQL (for reference, adapt as needed):"]
    for row in pinned_rows:
        lines.append(f"Q: {row.question}\nSQL: {row.sql}")
    for row in semantic_rows:
        lines.append(f"Q: {row.question}\nSQL: {row.sql}")
    return "\n\n".join(lines)


async def record_example(
    db_session: AsyncSession,
    question: str,
    sql: str,
    database_master_id: Optional[str],
    tables_used: Optional[List[str]] = None,
    had_repair: int = 0,
) -> None:
    """Persist a successful (question -> SQL) pair from live traffic,
    scoped to the database it was generated against."""
    if not question or not sql or not database_master_id:
        return

    embedding = await _embedder.generate_embedding(question[:MAX_QUESTION_CHARS])
    if not embedding:
        return

    example = SQLExample(
        question=question,
        sql=sql,
        tables_used=tables_used or [],
        embedding=embedding,
        had_repair=had_repair,
        source="auto",
        pinned=False,
        database_master_id=database_master_id,
    )
    db_session.add(example)
    await db_session.commit()


async def record_curated_example(
    db_session: AsyncSession,
    question: str,
    sql: str,
    database_master_id: str,
    tables_used: Optional[List[str]] = None,
) -> SQLExample:
    """Admin-entered example — always trusted, always surfaced first,
    scoped to one database."""
    embedding = await _embedder.generate_embedding(question[:MAX_QUESTION_CHARS])
    example = SQLExample(
        question=question,
        sql=sql,
        tables_used=tables_used or [],
        embedding=embedding or [0.0] * EMBEDDING_DIM,
        source="admin",
        pinned=True,
        database_master_id=database_master_id,
    )
    db_session.add(example)
    await db_session.commit()
    await db_session.refresh(example)
    return example