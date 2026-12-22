-- 005: флаг учёта попытки на интервью.
-- Попытка списывается сервером один раз при finished=True; save_skills
-- инкрементирует attempts_used только если флаг ещё не выставлен.
ALTER TABLE interviews ADD COLUMN IF NOT EXISTS attempt_registered BOOLEAN NOT NULL DEFAULT FALSE;

-- Backfill для интервью, завершённых до введения флага: если попытка уже
-- была учтена (маркер в pending_skills_data или профиль в skills_data
-- ссылаются на это интервью), помечаем её как учтённую, чтобы
-- повторный вызов /api/auth/skills не списал попытку дважды.
UPDATE interviews i
SET attempt_registered = TRUE
FROM users u
WHERE i.user_id = u.id
  AND i.finished = TRUE
  AND i.attempt_registered = FALSE
  AND (
      u.pending_skills_data->>'interview_id' = i.id
      OR u.skills_data->>'interview_id' = i.id
  );
