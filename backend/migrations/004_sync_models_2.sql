-- =========================================================
-- Verum — миграция 004: синхронизация с моделями (часть 2)
-- Идемпотентно: можно запускать повторно.
--
-- Колонки, которых нет ни в 001, ни в 002, ни в 003,
-- но которые есть в моделях auth.py / interview_store.py.
--
-- Команда:
--   docker exec -i verum_db psql -U verum_user -d verum_db < backend/migrations/004_sync_models_2.sql
-- =========================================================

-- users: счётчик просмотров профиля и поля профиля разработчика
ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_views INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS project_rate INTEGER;
ALTER TABLE users ADD COLUMN IF NOT EXISTS expected_salary INTEGER;

-- interviews: владелец интервью (в модели есть index=True)
ALTER TABLE interviews ADD COLUMN IF NOT EXISTS user_id INTEGER;
CREATE INDEX IF NOT EXISTS idx_interviews_user_id ON interviews(user_id);

-- turns: балл за ответ (используется оценщиком и отчётом)
ALTER TABLE turns ADD COLUMN IF NOT EXISTS score INTEGER;
