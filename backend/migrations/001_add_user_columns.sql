-- Миграция 001: experience_years + антифлуд для писем
-- Дата: 2026-12-05

ALTER TABLE users ADD COLUMN IF NOT EXISTS experience_years INTEGER;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_verify_sent_at TIMESTAMP;
CREATE INDEX IF NOT EXISTS idx_users_last_verify_sent_at ON users(last_verify_sent_at);
