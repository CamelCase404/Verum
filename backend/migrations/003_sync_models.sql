-- =========================================================
-- Verum — синхронизация существующей схемы с моделями
-- Идемпотентно: можно запускать повторно.
--
-- Команда:
--   docker exec -i verum_db psql -U verum_user -d verum_db < backend/migrations/003_sync_models.sql
-- =========================================================

-- users: поля, отсутствовавшие в 001/002
ALTER TABLE users ADD COLUMN IF NOT EXISTS tokens INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_verified BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_token VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS token_expires_at TIMESTAMP;

-- conversations / messages
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS tokens_spent INTEGER DEFAULT 0;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS refund_deadline TIMESTAMP;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS image_url VARCHAR(255);
ALTER TABLE messages ADD COLUMN IF NOT EXISTS is_read BOOLEAN DEFAULT FALSE;

-- interviews / turns
ALTER TABLE interviews ADD COLUMN IF NOT EXISTS job_id VARCHAR(50);
ALTER TABLE interviews ADD COLUMN IF NOT EXISTS library_id VARCHAR(100);
ALTER TABLE turns ADD COLUMN IF NOT EXISTS reference_data JSON;

-- verification_requests: по умолчанию кредит не зарезервирован
ALTER TABLE verification_requests
    ALTER COLUMN reserved_credit SET DEFAULT FALSE;
