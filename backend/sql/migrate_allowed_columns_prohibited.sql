-- Migration: allowed_columns + prohibited_items on config tables,
-- source/pinned on sql_examples (curated example bank).
-- Safe to re-run. Run against Chatbot DB.

ALTER TABLE internal_db_config
    ADD COLUMN IF NOT EXISTS allowed_columns TEXT,   -- JSON: {"table": ["col1","col2"]}
    ADD COLUMN IF NOT EXISTS prohibited_items TEXT;  -- JSON array of strings

ALTER TABLE client_masters
    ADD COLUMN IF NOT EXISTS allowed_columns TEXT,
    ADD COLUMN IF NOT EXISTS prohibited_items TEXT;

ALTER TABLE sql_examples
    ADD COLUMN IF NOT EXISTS source VARCHAR(10) NOT NULL DEFAULT 'auto',
    ADD COLUMN IF NOT EXISTS pinned BOOLEAN NOT NULL DEFAULT FALSE;