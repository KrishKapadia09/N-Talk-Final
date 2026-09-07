import asyncio
import traceback
from sqlalchemy import text
from app.db.session import engine

async def main():
    print("Testing connection to database configured in .env...")
    try:
        async with engine.connect() as conn:
            res = await conn.execute(text("SELECT 1"))
            print(f"Connection SUCCESS! Result: {res.scalar()}")
    except Exception as e:
        print("Connection FAILED!")
        print(f"Error type: {type(e)}")
        print(f"Error message: {e}")
        traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(main())
