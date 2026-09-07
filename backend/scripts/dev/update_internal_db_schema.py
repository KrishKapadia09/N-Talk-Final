import asyncio
import json
from sqlalchemy import text
from app.db.session import engine

REAL_SCHEMA = """-- Users table (Application End Users)
CREATE TABLE users (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    internal_user_id UUID,
    email VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL
);

-- Internal Users table (Admins/Internal Users)
CREATE TABLE internal_users (
    id UUID PRIMARY KEY,
    first_name VARCHAR(255) NOT NULL,
    last_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    contact_no VARCHAR(20),
    designation VARCHAR(100),
    user_type VARCHAR(50) NOT NULL DEFAULT 'internal_user',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL,
    last_login_at TIMESTAMP
);

-- Clients table (Client configurations)
CREATE TABLE client_masters (
    id UUID PRIMARY KEY,
    client_name VARCHAR(255) NOT NULL UNIQUE,
    client_website_url VARCHAR(500),
    ip_address VARCHAR(45) NOT NULL,
    port_no INTEGER,
    database_access BOOLEAN NOT NULL DEFAULT TRUE,
    database_master_id UUID,
    database_type VARCHAR(50),
    version VARCHAR(20),
    database_description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    instructions TEXT,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL,
    last_accessed_at TIMESTAMP,
    default_dataset_id UUID
);

-- Chat Sessions table (Conversations history sessions)
CREATE TABLE chat_sessions (
    id UUID PRIMARY KEY,
    mode VARCHAR(20) NOT NULL, -- 'chat', 'sql', 'document'
    title VARCHAR(255) NOT NULL,
    user_id UUID REFERENCES internal_users(id),
    client_id UUID REFERENCES client_masters(id),
    dataset_id UUID,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL
);

-- Chat Messages table (Individual chat messages)
CREATE TABLE chat_messages (
    id UUID PRIMARY KEY,
    session_id UUID NOT NULL REFERENCES chat_sessions(id),
    role VARCHAR(20) NOT NULL, -- 'user', 'assistant'
    mode VARCHAR(20) NOT NULL, -- 'chat', 'sql', 'document'
    content TEXT NOT NULL,
    metadata_json JSONB,
    created_at TIMESTAMP NOT NULL
);

-- Datasets table (Structured datasets registered in the system)
CREATE TABLE datasets (
    id UUID PRIMARY KEY,
    tenant_id UUID,
    dataset_name VARCHAR(255) NOT NULL,
    physical_table_name VARCHAR(255) NOT NULL,
    description TEXT,
    access_level VARCHAR(50) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by_user_id UUID,
    owner_type VARCHAR(50), -- 'user', 'client'
    owner_user_id UUID REFERENCES internal_users(id),
    owner_client_id UUID REFERENCES client_masters(id),
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL
);

-- Documents table (Uploaded documents for RAG)
CREATE TABLE documents (
    id UUID PRIMARY KEY,
    filename VARCHAR(255) NOT NULL,
    file_type VARCHAR(50) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size INTEGER NOT NULL,
    session_id UUID NOT NULL REFERENCES chat_sessions(id),
    chunk_count INTEGER DEFAULT 0,
    status VARCHAR(50),
    dataset_id UUID REFERENCES datasets(id),
    uploaded_by_user_id UUID REFERENCES internal_users(id),
    uploaded_by_client_id UUID REFERENCES client_masters(id),
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL
);

-- API Usage Analytics table (Access logs and execution statistics)
CREATE TABLE api_usage_analytics (
    id UUID PRIMARY KEY,
    client_id UUID REFERENCES client_masters(id),
    user_id UUID REFERENCES internal_users(id),
    endpoint VARCHAR(255) NOT NULL,
    method VARCHAR(10) NOT NULL,
    query_type VARCHAR(50) NOT NULL, -- 'sql', 'chat', 'document'
    status_code INTEGER NOT NULL,
    response_time_ms DOUBLE PRECISION NOT NULL,
    rows_affected INTEGER,
    data_size_bytes INTEGER,
    error_message TEXT,
    user_agent VARCHAR(255),
    ip_address VARCHAR(45),
    request_id VARCHAR(255),
    created_at TIMESTAMP NOT NULL
);
"""

REAL_ALLOWED_TABLES = [
    "users",
    "internal_users",
    "client_masters",
    "chat_sessions",
    "chat_messages",
    "datasets",
    "documents",
    "api_usage_analytics"
]

async def main():
    async with engine.begin() as conn:
        print("Updating internal_db_config table with actual schema and allowed tables...")
        allowed_tables_json = json.dumps(REAL_ALLOWED_TABLES)
        
        # Check if the config exists
        res = await conn.execute(text("SELECT COUNT(*) FROM internal_db_config"))
        count = res.scalar()
        
        if count > 0:
            await conn.execute(
                text("""
                    UPDATE internal_db_config 
                    SET database_schema = :schema, 
                        allowed_tables = :allowed_tables,
                        updated_at = NOW()
                """),
                {"schema": REAL_SCHEMA, "allowed_tables": allowed_tables_json}
            )
            print("Successfully updated existing internal_db_config row.")
        else:
            print("No internal_db_config row found! Please seed database_master first.")

if __name__ == "__main__":
    asyncio.run(main())
