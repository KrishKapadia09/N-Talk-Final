"""
CLIENT MASTER DATABASE AND DYNAMIC PROMPT SYSTEM

This document explains how to use the new client master database and dynamic prompt system.

## Overview

The system allows you to:
1. Register clients in the database with their database configurations
2. Automatically generate client-specific SQL prompts
3. Validate client access via security tokens
4. Restrict SQL queries to allowed tables per client

## Database Schema

The client_masters table contains:
- client_name: Unique name for the client
- client_website_url: Optional URL of client's website
- ip_address: IP address of client's database
- port_no: Port number of client's database
- database_type: Type of database (PostgreSQL, MySQL, Oracle, etc.)
- version: Database version (e.g., "16.0")
- database_description: Optional description of the database
- database_schema: Database schema definition (formatted or JSON)
- allowed_tables: JSON array of tables allowed for SQL queries
- security_token: Unique authentication token for API access
- is_active: Boolean flag to enable/disable client
- instructions: Optional client-specific SQL generation instructions
- created_at, updated_at, last_accessed_at: Timestamps

## Setup Instructions

### 1. Run Database Migration

Execute the migration script to create the client_masters table:
```bash
psql -U postgres -d postgres -f backend/sql/migrate_clients.sql
```

### 2. Register a Client (Example)

```python
from sqlalchemy.orm import Session
from app.services.client_service import ClientService
import json
import uuid

db: Session  # Your database session
client_service = ClientService(db)

# Example client configuration
client = client_service.create_client(
    client_name="TechCorp Inc",
    client_website_url="https://techcorp.example.com",
    ip_address="192.168.1.100",
    port_no=5432,
    database_type="PostgreSQL",
    version="16.0",
    database_description="TechCorp's production database",
    database_schema=json.dumps({
        "users": ["id", "name", "email", "role"],
        "products": ["id", "name", "price", "category"],
        "orders": ["id", "user_id", "product_id", "quantity", "created_at"]
    }),
    allowed_tables=json.dumps(["users", "products", "orders"]),
    security_token=str(uuid.uuid4()),
    instructions="Always use HTTPS. Never expose sensitive user data like passwords."
)
```

### 3. Use Client Token in API Requests

#### Option 1: Using X-Client-Token Header (Recommended)
```bash
curl -X POST http://localhost:8000/api/v1/sql/generate \
  -H "X-Client-Token: your-security-token-here" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "Show all users with their orders",
    "execute": true,
    "chart": true
  }'
```

#### Option 2: Using Authorization Bearer Header
```bash
curl -X POST http://localhost:8000/api/v1/sql/generate \
  -H "Authorization: Bearer your-security-token-here" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "Show all users with their orders",
    "execute": true,
    "chart": true
  }'
```

## How Dynamic Prompts Work

### Without Client (Default Behavior)
Uses the static SQL_SYSTEM_PROMPT defined in app/utils/prompts.py

### With Client (Dynamic Behavior)
1. Client sends request with security token
2. Server fetches client configuration from database
3. Dynamic prompt is generated using generate_dynamic_sql_prompt()
4. Prompt includes:
   - Client's database type and version
   - Client's database schema
   - List of allowed tables
   - Client-specific instructions
   - Database-specific SQL syntax hints

Example dynamic prompt excerpt:
```
You are an expert SQL query generator for PostgreSQL 16.0.
Your task is to convert natural language requests into valid, safe SQL SELECT queries.

Database Information:
- Database Type: PostgreSQL 16.0
- Description: TechCorp's production database

Database Schema:
{schema details...}

Allowed Tables for Queries:
- users
- products
- orders

Rules:
0. Follow all access restrictions - only query from allowed tables listed above
1. Generate ONLY SELECT queries - no INSERT, UPDATE, DELETE, CREATE, DROP, or other operations
...
10. Validate that all referenced tables are in the allowed tables list

Client-Specific Instructions:
Always use HTTPS. Never expose sensitive user data like passwords.

Generate the SQL query now.
```

## Integration in API Endpoints

Example of updating SQL endpoint to use client configuration:

```python
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.services.sql_service import SQLService
from app.utils.client_auth import validate_client_token
from app.utils.client_config import get_client_config_and_prompt

@router.post("/generate")
async def generate_sql(
    http_request: Request,
    request: SQLGenerateRequest,
    db: Session = Depends(get_db)
):
    try:
        # Extract and validate client token
        client_token = validate_client_token(http_request)
        
        # Get client configuration and dynamic prompt
        client_config, dynamic_prompt = get_client_config_and_prompt(db, client_token)
        
        # Create SQL service with dynamic prompt
        if dynamic_prompt:
            sql_service = SQLService(system_prompt=dynamic_prompt)
            logger.info(f"Using dynamic prompt for client: {client_config['client_name']}")
        else:
            sql_service = SQLService()
            logger.warning("Using default prompt - dynamic prompt generation failed")
        
        # Generate SQL
        result = await sql_service.generate_sql(request.query)
        
        # Rest of the endpoint logic...
        
    except HTTPException as e:
        raise e
    except Exception as e:
        logger.error(f"Error: {str(e)}")
        raise HTTPException(status_code=500, detail="Internal server error")
```

## Security Considerations

1. **Token Storage**: Security tokens are stored in the database. Use strong, unique tokens (minimum 10 characters recommended).

2. **Token Validation**: Always validate client tokens before proceeding with SQL generation.

3. **Table Restrictions**: The allowed_tables configuration is enforced at the prompt level and additionally validated server-side.

4. **Active Status**: Deactivate clients by setting is_active=False to revoke access.

5. **Rate Limiting**: Implement rate limiting per client token to prevent abuse.

6. **Audit Logging**: last_accessed_at is automatically updated for audit trails.

## Example Client Configurations

### PostgreSQL Client
```json
{
  "client_name": "PostgresDB",
  "database_type": "PostgreSQL",
  "version": "16.0",
  "ip_address": "db.example.com",
  "port_no": 5432,
  "database_schema": "{\"table1\": [...], \"table2\": [...]}",
  "allowed_tables": "[\"table1\", \"table2\"]",
  "instructions": "Use proper PostgreSQL syntax. Window functions are supported."
}
```

### MySQL Client
```json
{
  "client_name": "MysqlDB",
  "database_type": "MySQL",
  "version": "8.0.28",
  "ip_address": "mysql.example.com",
  "port_no": 3306,
  "database_schema": "{\"users\": [...], \"transactions\": [...]}",
  "allowed_tables": "[\"users\", \"transactions\"]",
  "instructions": "Use MySQL 8.0 syntax. JSON functions available."
}
```

### Oracle Client
```json
{
  "client_name": "OracleDB",
  "database_type": "Oracle",
  "version": "21c",
  "ip_address": "oracle.example.com",
  "port_no": 1521,
  "database_schema": "{\"customers\": [...], \"orders\": [...]}",
  "allowed_tables": "[\"customers\", \"orders\"]",
  "instructions": "Use Oracle SQL syntax. Include sequences for ID generation."
}
```

## Managing Clients

### List All Clients
```python
from app.services.client_service import ClientService
from app.db.session import SessionLocal

db = SessionLocal()
client_service = ClientService(db)
clients = client_service.get_all_clients(active_only=True)

for client in clients:
    print(f"- {client.client_name}: {client.database_type} {client.version}")
```

### Update Client Configuration
```python
client_service.update_client(
    client_id="uuid-here",
    allowed_tables=json.dumps(["users", "products", "orders", "payments"]),
    instructions="Updated instructions"
)
```

### Deactivate Client
```python
client_service.delete_client(client_id="uuid-here")  # Soft delete
# or
client_service.toggle_client_status(client_id="uuid-here")
```

## Troubleshooting

### Issue: "Client authentication token not provided"
**Solution**: Ensure you're sending the security token in:
- X-Client-Token header (recommended), or
- Authorization: Bearer header

### Issue: "Table 'X' is not in the allowed tables list"
**Solution**: 
1. Update the client's allowed_tables configuration
2. Regenerate the dynamic prompt by making a new request

### Issue: Dynamic prompt not being used
**Solution**:
1. Verify client_token is valid and client exists in database
2. Check is_active=True for the client
3. Enable debug logging to see if prompt generation fails

## Future Enhancements

1. Add IP whitelist validation
2. Implement rate limiting per client token
3. Add request/response logging per client
4. Create admin panel for client management
5. Add encryption for sensitive fields (IP, port)
6. Implement client-specific access policies
7. Add analytics dashboard for client API usage
"""

__doc__ = __doc__  # Make this helpful when imported as module
