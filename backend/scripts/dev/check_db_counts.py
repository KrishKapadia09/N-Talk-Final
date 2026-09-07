import asyncio
from sqlalchemy import text
from app.db.session import engine
from app.core.config import settings

async def main():
    print('DATABASE_URL =', settings.DATABASE_URL)
    async with engine.connect() as conn:
        queries = [
            'select current_database()',
            'select count(*) from chat_sessions',
            'select count(*) from documents',
            'select count(*) from document_chunks',
            "select count(*) from documents where filename ilike '%tender_277670%'",
        ]
        for q in queries:
            result = await conn.execute(text(q))
            print(f"{q} => {result.scalar()}")

if __name__ == '__main__':
    asyncio.run(main())
