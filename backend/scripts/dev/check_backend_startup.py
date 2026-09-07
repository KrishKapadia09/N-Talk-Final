import asyncio
from app.main import app
from app.db.session import engine
from sqlalchemy import text

async def test_startup():
    print("Simulating backend startup database checks...")
    try:
        async with engine.connect() as conn:
            # Let's inspect the database connection
            res = await conn.execute(text("SELECT current_database(), current_user"))
            db_info = res.fetchone()
            print(f"Startup DB test Success! Database: {db_info[0]}, User: {db_info[1]}")
    except Exception as e:
        print("Startup DB test Failed!")
        print(e)

if __name__ == "__main__":
    asyncio.run(test_startup())
