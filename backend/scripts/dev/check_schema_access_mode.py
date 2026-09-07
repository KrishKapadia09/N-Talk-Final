import asyncio
from sqlalchemy import text
from app.db.session import engine

QUERIES = [
    "select column_name from information_schema.columns where table_name='chat_sessions' and column_name in ('client_id','dataset_id') order by column_name",
    "select column_name from information_schema.columns where table_name='documents' and column_name in ('dataset_id','uploaded_by_user_id','uploaded_by_client_id') order by column_name",
    "select column_name from information_schema.columns where table_name='client_masters' and column_name='default_dataset_id'",
    "select column_name from information_schema.columns where table_name='datasets' and column_name in ('owner_type','owner_user_id','owner_client_id') order by column_name",
]


async def main():
    async with engine.connect() as conn:
        for i, q in enumerate(QUERIES, start=1):
            r = await conn.execute(text(q))
            print(f"Q{i}: {[x[0] for x in r.fetchall()]}")


if __name__ == "__main__":
    asyncio.run(main())
