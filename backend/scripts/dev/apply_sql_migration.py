"""Apply SQL migration file using the app async DB engine.

Usage:
  python apply_sql_migration.py sql/migrate_dataset_access_modes.sql
"""
import asyncio
import sys
from pathlib import Path

from sqlalchemy import text

from app.db.session import engine


def split_sql_statements(sql_text: str):
    """Simple SQL splitter suitable for this migration style."""
    statements = []
    current = []
    for line in sql_text.splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("--"):
            continue
        current.append(line)
        if stripped.endswith(";"):
            stmt = "\n".join(current).strip()
            if stmt:
                statements.append(stmt)
            current = []
    tail = "\n".join(current).strip()
    if tail:
        statements.append(tail)
    return statements


async def apply_sql_file(file_path: Path):
    sql_text = file_path.read_text(encoding="utf-8")
    statements = split_sql_statements(sql_text)

    print(f"Applying {len(statements)} statements from {file_path} ...")

    async with engine.begin() as conn:
        for idx, stmt in enumerate(statements, start=1):
            await conn.execute(text(stmt))
            print(f"  [{idx}/{len(statements)}] OK")

    print("Migration applied successfully.")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python apply_sql_migration.py <sql-file-path>")
        sys.exit(1)

    target = Path(sys.argv[1])
    if not target.exists():
        print(f"SQL file not found: {target}")
        sys.exit(1)

    asyncio.run(apply_sql_file(target))
