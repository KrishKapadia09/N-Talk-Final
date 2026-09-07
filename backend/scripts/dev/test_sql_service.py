import asyncio
import traceback
from app.services.sql_service import SQLService
from app.db.session import engine

async def main():
    print("Testing SQLService generate and execute...")
    try:
        sql_service = SQLService()
        
        # Test 1: Generate SQL for a query
        user_query = "name: jay"
        print(f"1. Generating SQL for query: '{user_query}'...")
        gen_res = await sql_service.generate_sql(user_query)
        print(f"Generation result: {gen_res}")
        
        # Test 2: Execute the generated SQL
        sql_query = gen_res.get("sql")
        if sql_query:
            print(f"\n2. Executing generated SQL: '{sql_query}'...")
            exec_res = await sql_service.execute_sql(sql_query)
            print(f"Execution result columns: {exec_res.get('columns')}")
            print(f"Execution result rows count: {exec_res.get('row_count')}")
            print(f"Execution first row: {exec_res.get('data')[:1] if exec_res.get('data') else []}")
        else:
            print("No SQL query generated to execute.")
            
    except Exception as e:
        print("\nSQLService Test FAILED!")
        print(f"Error type: {type(e)}")
        print(f"Error message: {e}")
        traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(main())
