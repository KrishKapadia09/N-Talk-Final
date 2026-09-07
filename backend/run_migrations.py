"""
Run backend/sql/migrate_user_database_access.sql against the app's own
configured database — no psql binary required.

Usage (from the backend/ directory, with your venv active):
    python run_migration.py
"""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from app.core.config import settings
import asyncpg


async def main():
    sql_path = Path(__file__).resolve().parent / "sql" / "migrate_user_database_access.sql"
    sql = sql_path.read_text(encoding="utf-8")

    # settings.DATABASE_URL is an asyncpg SQLAlchemy URL
    # (postgresql+asyncpg://user:pass@host:port/dbname) — asyncpg.connect
    # wants the plain postgresql:// form, so strip the +asyncpg driver tag.
    raw_url = settings.DATABASE_URL.replace("postgresql+asyncpg://", "postgresql://", 1)

    print(f"Connecting to: {raw_url.split('@')[-1]}")  # don't print credentials
    conn = await asyncpg.connect(raw_url)
    try:
        # asyncpg.execute runs one statement at a time; split on blank-line-
        # separated statements is fragile with this file's comments, so just
        # hand the whole script to execute() — asyncpg supports multi-
        # statement scripts via connection.execute() for simple DDL/DML like
        # this (no $$-quoted function bodies here).
        await conn.execute(sql)
        print("Migration applied successfully.")

        # quick sanity check
        table_exists = await conn.fetchval(
            "SELECT to_regclass('public.internal_user_database_access') IS NOT NULL"
        )
        row_count = await conn.fetchval("SELECT count(*) FROM internal_user_database_access") if table_exists else 0
        print(f"Table exists: {table_exists}, rows: {row_count}")
    finally:
        await conn.close()


if __name__ == "__main__":
    asyncio.run(main())