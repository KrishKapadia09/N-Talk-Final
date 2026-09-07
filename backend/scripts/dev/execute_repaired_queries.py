import asyncio
from sqlalchemy import text
from app.db.session import engine

Q1 = "SELECT id, filename, created_at FROM documents ORDER BY created_at DESC LIMIT 5"
Q2 = "SELECT d.id, d.dataset_name, d.description, d.created_at, c.client_name as client_name FROM datasets d LEFT JOIN client_masters c ON d.owner_client_id = c.id ORDER BY d.created_at DESC LIMIT 5"


async def main():
    async with engine.connect() as conn:
        for q in [Q1, Q2]:
            print("---", q)
            res = await conn.execute(text(q))
            rows = res.fetchall()
            print("rows:", len(rows))
            for row in rows[:2]:
                print(row)


if __name__ == "__main__":
    asyncio.run(main())
