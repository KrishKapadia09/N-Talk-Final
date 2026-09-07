"""
Build ONE multi-task fine-tune set covering all 3 modes: sql, chat, document.

Why DB not log file: app.log only has full text for the SQL task
(question + generated SQL are logged in full). Chat and document-QA
answers are only logged as chunk counts/lengths, not the actual text.
The DB has everything, in full, already tagged by mode, with user
feedback (up/down) you can use to filter bad examples out.

Each mode gets its OWN system prompt in the training example — same
system prompt your app already sends per-mode in production
(SQL_SYSTEM_PROMPT / DOCUMENT_QA_SYSTEM_PROMPT / chat prompt).
This is what makes ONE model behave like 3 specialists: it learns
"this system prompt -> this kind of answer", same routing your code
already does at inference time.

Usage:
  python extract_training_data_db.py --db-url "postgresql://user:pass@localhost/dbname" --out multitask_finetune.jsonl
"""
import argparse
import asyncio
import json

from sqlalchemy import select
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker

SQL_SYSTEM_PROMPT = (
    "You are a SQL generation assistant. Given a user question and database "
    "schema context, generate a single valid SQL query. Respond with SQL only."
)
DOCUMENT_QA_SYSTEM_PROMPT = (
    "You are a document Q&A assistant. Answer the user's question using only "
    "the provided document context. If the answer isn't in the context, say so."
)
CHAT_SYSTEM_PROMPT = (
    "You are a helpful, concise assistant for this company's internal chatbot."
)

SYSTEM_BY_MODE = {
    "sql": SQL_SYSTEM_PROMPT,
    "document": DOCUMENT_QA_SYSTEM_PROMPT,
    "chat": CHAT_SYSTEM_PROMPT,
}


async def extract(db_url: str, out_path: str, min_feedback_ok: bool = True):
    if "postgresql://" in db_url:
        db_url = db_url.replace("postgresql://", "postgresql+asyncpg://")

    engine = create_async_engine(db_url)
    Session = async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)

    # Import your actual models so schema always matches reality
    import sys, os
    sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", ".."))
    from app.models.session import ChatSession, ChatMessage  # noqa

    counts = {"sql": 0, "chat": 0, "document": 0, "skipped_feedback": 0}

    async with Session() as session:
        result = await session.execute(select(ChatSession))
        chat_sessions = result.scalars().all()

        with open(out_path, "w", encoding="utf-8") as f:
            for cs in chat_sessions:
                mode = cs.mode
                if mode not in SYSTEM_BY_MODE:
                    continue

                msg_result = await session.execute(
                    select(ChatMessage)
                    .where(ChatMessage.session_id == cs.id)
                    .order_by(ChatMessage.created_at)
                )
                messages = msg_result.scalars().all()

                # walk consecutive user -> assistant pairs
                for i in range(len(messages) - 1):
                    user_msg = messages[i]
                    asst_msg = messages[i + 1]
                    if user_msg.role != "user" or asst_msg.role != "assistant":
                        continue

                    # skip examples the user thumbs-downed — don't train on bad answers
                    if asst_msg.feedback == "down":
                        counts["skipped_feedback"] += 1
                        continue

                    if not user_msg.content.strip() or not asst_msg.content.strip():
                        continue

                    record = {
                        "mode": mode,
                        "messages": [
                            {"role": "system", "content": SYSTEM_BY_MODE[mode]},
                            {"role": "user", "content": user_msg.content.strip()},
                            {"role": "assistant", "content": asst_msg.content.strip()},
                        ],
                    }
                    f.write(json.dumps(record, ensure_ascii=False) + "\n")
                    counts[mode] += 1

    print(f"sql examples:      {counts['sql']}")
    print(f"chat examples:     {counts['chat']}")
    print(f"document examples: {counts['document']}")
    print(f"skipped (down-voted): {counts['skipped_feedback']}")
    print(f"written to {out_path}")

    total = counts["sql"] + counts["chat"] + counts["document"]
    if total > 0:
        smallest = min(counts["sql"], counts["chat"], counts["document"])
        if smallest < total * 0.15:
            print(
                "\nWARNING: one mode is badly underrepresented. A LoRA trained on "
                "this will skew toward the dominant mode. Either collect more "
                "conversations in the weak mode, or duplicate/oversample it in "
                "the jsonl before training (see --balance flag idea below)."
            )


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--db-url", required=True, help="e.g. postgresql://user:pass@localhost:5432/chatbot")
    ap.add_argument("--out", default="multitask_finetune.jsonl")
    args = ap.parse_args()
    asyncio.run(extract(args.db_url, args.out))


if __name__ == "__main__":
    main()