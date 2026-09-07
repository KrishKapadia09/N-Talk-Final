-- Adds multi-database access per internal user (a user can be assigned N
-- databases instead of exactly one), plus per-session active-database
-- tracking for SQL mode.
-- Run with: psql -U postgres -d Chatbot -f backend/sql/migrate_user_database_access.sql

CREATE TABLE IF NOT EXISTS internal_user_database_access (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES internal_users(id) ON DELETE CASCADE,
    database_master_id UUID NOT NULL REFERENCES database_master(id) ON DELETE CASCADE,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_by UUID NULL REFERENCES internal_users(id) ON DELETE SET NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_internal_user_database_access UNIQUE (user_id, database_master_id)
);

CREATE INDEX IF NOT EXISTS idx_internal_user_database_access_user ON internal_user_database_access(user_id);
CREATE INDEX IF NOT EXISTS idx_internal_user_database_access_db ON internal_user_database_access(database_master_id);

-- Backfill: every user who already has a single database_master_id set on
-- internal_users gets a matching row here, flagged as their default, so
-- nobody loses access on upgrade.
INSERT INTO internal_user_database_access (id, user_id, database_master_id, is_default, created_at, updated_at)
SELECT gen_random_uuid(), iu.id, iu.database_master_id, TRUE, NOW(), NOW()
FROM internal_users iu
WHERE iu.database_master_id IS NOT NULL
ON CONFLICT (user_id, database_master_id) DO NOTHING;

-- Session-level "which DB is this SQL conversation pinned to" tracking.
ALTER TABLE chat_sessions ADD COLUMN IF NOT EXISTS active_database_master_id UUID NULL REFERENCES database_master(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_chat_sessions_active_database_master_id ON chat_sessions(active_database_master_id);
