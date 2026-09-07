import asyncio
from sqlalchemy import text
from app.db.session import engine

QUERIES = [
    "select count(*) as c from documents",
    "select count(*) as c from datasets",
    "select column_name from information_schema.columns where table_name='documents' order by ordinal_position",
    "select column_name from information_schema.columns where table_name='datasets' order by ordinal_position",
    "select column_name from information_schema.columns where table_name='client_masters' order by ordinal_position",
]

async def main():
    async with engine.connect() as conn:
        for q in QUERIES:
            print("---", q)
            res = await conn.execute(text(q))
            rows = res.fetchall()
            for row in rows[:100]:
                print(row)

if __name__ == "__main__":
    asyncio.run(main())
