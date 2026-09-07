-- Migration: scope sql_examples (SQL RAG example bank) to one database each,
-- instead of being shared/global across every database.
-- Safe to re-run. Run against the Chatbot (app) DB, AFTER
-- migrate_sql_examples_768.sql (table must already exist).

ALTER TABLE sql_examples
    ADD COLUMN IF NOT EXISTS database_master_id UUID REFERENCES database_master(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_sql_examples_database_master_id
    ON sql_examples (database_master_id);

-- NOTE: any pre-existing rows will have database_master_id = NULL and will
-- no longer be retrieved by the generator (retrieve_examples() now requires
-- a database_master_id match). If you have valuable existing examples,
-- backfill them manually, e.g.:
--   UPDATE sql_examples SET database_master_id = '<uuid-of-the-right-database>'
--   WHERE database_master_id IS NULL;
