# QWEN.md — Verum

## Общее описание

**Verum** — платформа технического скрининга разработчиков через ИИ-собеседования. Кандидаты проходят 3-этапное интервью с записью видео, получают оценку навыков и грейд (`Junior` / `Middle` / `Senior` / `Reject`). Компании размещают вакансии, ищут кандидатов, запрашивают/подтверждают верификацию и общаются с кандидатами в чате.

- Фронтенд: `https://verumskills.ru`
- API: `https://api.verumskills.ru`
- Основной портал: `verum/` (React + TypeScript + Vite + Tailwind + Zustand)
- Приложение собеседования: `Verum_Test_Skills/frontend_skills/` (React + TypeScript + Vite + Tailwind)

## Архитектура

```text
Verum/
├── backend/                              # FastAPI + SQLAlchemy async + GigaChat
│   ├── app/
│   │   ├── main.py                       # Точка входа приложения, lifespan/init_db, middleware, routers
│   │   ├── config.py                     # Settings из backend/.env, тарифы PLANS, CORS, флаги
│   │   ├── auth.py                       # UserDB и SaaS-модели, JWT, пароли, get_db/get_current_user
│   │   ├── schemas.py                    # Pydantic-схемы запросов/ответов
│   │   ├── gigachat_client.py            # Клиент GigaChat (ask_chat / ask_text)
│   │   ├── ai_adapter.py                 # Обёртка ask() + extract_json() для feed/guides
│   │   ├── prompts.py                    # SYSTEM_GENERATOR, оценка, отчёты, STAGE_DESCRIPTIONS
│   │   ├── interview_store.py            # Отдельный engine/Base: DBInterview (interviews), DBTurn (turns)
│   │   ├── feed_store.py                 # Таблицы stack_feed / skill_guides на Base из auth.py
│   │   ├── feed_service.py               # Парсинг RSS/Atom, кэш 72ч, ИИ-выборка публикаций
│   │   ├── feed_sources.py               # Источники по стекам, нормализация стека
│   │   ├── guides_catalog.py             # Подбор материалов под слабые компетенции
│   │   └── routers/
│   │       ├── auth.py                   # Регистрация, логин, профили, поиск, загрузки, /skills
│   │       ├── auth_github.py            # GitHub OAuth
│   │       ├── interview.py              # Сборка interview_flow + interview_analytics
│   │       ├── interview_flow.py         # /start, /answer, попытки, блокировки
│   │       ├── interview_agents.py       # Генерация вопросов и оценка ответов
│   │       ├── interview_analytics.py    # /report, skill_comments, итоговый отчёт
│   │       ├── interview_constants.py    # Стадии: 5 + 3 + 2 = 10 вопросов
│   │       ├── interview_topics.py       # MODERN, _FAMILY, повторы тем, sanitize
│   │       ├── billing.py                # Тарифы, подписка, topup, usage
│   │       ├── company.py                # parse-job, заявки на верификацию, hire
│   │       ├── admin.py                  # Модерация verification_requests
│   │       ├── vacancy.py                # Публичные вакансии и получение по id/slug
│   │       ├── chat.py                   # Чаты, сообщения, WebSocket, загрузка изображений
│   │       ├── catalog.py                # Справочник уровней/стеков/языков/библиотек
│   │       ├── media.py                  # Загрузка видео/аудио интервью
│   │       ├── github.py                 # Анализ GitHub профиля
│   │       └── feed.py                   # /api/feed/stack, /guides, /refresh (admin)
│   ├── migrations/                       # 001, 002, 003 — SQL-миграции PostgreSQL
│   ├── create_admin.py                   # Создание admin-пользователя
│   ├── requirements.txt
│   └── Dockerfile
├── verum/                                # Основной портал (лендинг, кабинеты, поиск, биллинг)
├── Verum_Test_Skills/frontend_skills/    # Приложение теста/интервью
├── docker-compose.yml                    # Локальный запуск
├── docker-compose.prod.yml               # Продакшен
├── nginx.prod.conf
└── QWEN.md
```

## База данных

PostgreSQL в контейнере `verum_db`. Модели описаны в двух местах:

- `backend/app/auth.py` (`Base`): `users`, `conversations`, `messages`, `subscriptions`, `invoices`, `usage_logs`, `vacancy_applications`, `verification_requests`
- `backend/app/interview_store.py` (отдельный `Base`): `interviews`, `turns` (таблица ответов называется `turns`, а не `interview_turns`)
- `backend/app/feed_store.py` (добавляет в `Base` из `auth.py`): `stack_feed`, `skill_guides`

На старте приложения `main.py` через `lifespan` вызывает `init_auth_db()` и `init_interview_db()` — `create_all()` создаёт отсутствующие таблицы. Для существующей БД нужно применять SQL-миграции:

- `001_add_user_columns.sql`
- `002_saas_models.sql`
- `003_sync_models.sql` — поля, отсутствовавшие в 001/002; также меняет default `verification_requests.reserved_credit` на `FALSE`.

## Ключевые модули

### 1. Интервью: этапы и генерация вопросов (`interview_flow.py`, `interview_agents.py`)

- Stage 0 — **AI-Driven Prompting** (5 вопросов): кандидат пишет ТЗ/промпт для ИИ-ассистента.
- Stage 1 — **Ревью ИИ-кода** (3 вопроса): поиск скрытого дефекта в коде с реальным API библиотеки.
- Stage 2 — **Стресс-тест** (2 вопроса): диагностика аварии по логам + критика вредного совета ИИ.
- Итого: 10 вопросов.

Генерация:

- `_generate_pure_question(stage, it)` использует `SYSTEM_GENERATOR` и GigaChat.
- Область/механизм модель выбирает сама, без whitelist'ов; ротация через `area_directive(covered)` и `topic_repeats()`.
- Валидаторы (проверяются на каждой попытке, без «последней попытки с послаблениями»):
    - `obsolete_hits()` — устаревшие API (`Startup.cs`, `IHostingEnvironment`, `@app.on_event` и т.д.);
    - `_is_too_complex_for_junior()` — отбраковка сложных тем для Junior на всех стадиях;
    - `_is_too_easy_for_level()` — минимальная сложность для Middle/Senior;
    - `topic_repeats()` и `question_repeats()` — повторы по теме и по смыслу/формулировке вопроса;
    - проверка длины кода (`≥200` символов и `≥8` строк для stage 1, `≥6` для stage 2);
    - проверка эталона (`≥60` символов);
    - проверка использования библиотеки `_code_uses_lib()` на всех стадиях (где выбрана библиотека).
- Генерация делает до 7 попыток; при ошибке следующая попытка получает причину отказа. Статические fallback-вопросы/сниппеты не используются: если ИИ не вернул корректный ответ — `503`.
- JSON-слой: `_parse_json()` (markdown-фенсы, комментарии, trailing comma, обрезка, реальные переносы строк, `raw_decode`, ручное извлечение) + `_repair_json_with_ai()` + `_ask_json()` с повторами и строгой валидацией.

### 2. Оценка ответов (`interview_agents.py`)

- `_evaluate_answer(stage, it, question, answer, is_skip)` использует `SYSTEM_EVALUATOR_BASE` + `SYSTEM_EVALUATOR_RUBRICS`.
- Если рубрика обрезана/неполная — нормировка `awarded / max_points * 100` (`_rubric_score`).
- Оценка `0-15` — ответ не по теме; при `score <= 15` интервью сразу помечается `rejected`, и попытка фиксируется в профиле пользователя (`_register_rejected_attempt`).
- Оценщик вызывается через `_ask_json()` с повторами/repair; при невалидном ответе ИИ возвращается `503`, дефолтные баллы-заглушки не используются.
- Пропуск (`___SKIP___`) = 0 баллов, не считается отказом; при пропуске >50% вопросов отчёт — Reject.
- Служебные маркеры: `___ABORT___`, `___TAB_SWITCH_FAIL___` завершают интервью как rejected и учитывают попытку.

### 3. Отчёт и компетенции (`interview_analytics.py`)

- `GET /api/interview/{interview_id}/report` — требует завершённое интервью; rate-limit `10/minute`.
- `build_final_report(it)` — единая серверная генерация отчёта и профиля: два строгих JSON-запроса к GigaChat (`SYSTEM_REPORT`, `SYSTEM_SKILL_REPORT`) с ретраями/repair и кэшем в памяти на 6 часов.
- Грейд: `Reject` < 15, `Junior` 15–50, `Middle` 50–75, `Senior` > 75.
- Уровень кандидата — нижняя граница: Junior не может получить Middle/Senior, Middle — Senior.
- Компетенции:
    - Architecture = avg(stage 0, stage 2)
    - Code Understanding = stage 1
    - Prompting = stage 0
    - Adaptability = stage 2
    - Soft Skills = общий балл
- `skill_comments` (все 5 навыков), `top_strengths`, `top_gaps`, `ai_resume`, `evidence/gaps` по стадиям формируются через ИИ и проходят строгую валидацию; числовые баллы/вердикты пересчитываются сервером.
- `POST /api/auth/skills` сохраняет результат: принимает **только** завершённое интервью владельца, `interview_id` обязателен; клиентские текстовые/балльные поля игнорируются — профиль строится через `build_final_report()`.

### 4. Актуальность стеков (`interview_topics.py`)

- `MODERN` — целевые версии и запрещённое легаси для 20+ языков/стеков.
- `area_directive(covered)` — требование новой области без списков тем.
- `topic_repeats(topic, covered)` — детектор повторов по ключевым словам (порог ~50%).
- `sanitize_question(text)` — очистка служебных полей/JSON-ключей из текста задания.

### 5. Авторизация и безопасность (`auth.py`, `routers/auth.py`, `routers/auth_github.py`)

- JWT (`HS256`), `SECRET_KEY` обязателен и ≥32 символов при `ENV=production`; в dev без ключа генерируется временный.
- Роли: `developer`, `company`, `admin`.
- **Самостоятельная регистрация с ролью `admin` запрещена** (`403`). Администратор создаётся только скриптом `backend/create_admin.py`.
- GitHub OAuth: роль из query sanitize'ится до `developer`/`company`; `state` обязателен и проверяется через сессию; email выбирается только verified.
- Пароли — `pwdlib` (Argon2). `banned="true"` проверяется в `get_current_user` (защищённые эндпоинты возвращают `403`); `get_current_user_optional` бан не проверяет.
- Проверка владельца интервью перед `/answer`, `/report`, загрузкой видео и `/auth/skills`.
- Загрузка файлов проверяется через `python-magic`; ограничения размеров: аватары/изображения ≤10 МБ, чат ≤2 МБ, видео интервью ≤500 МБ.

### 6. Rate limiting

`limiter` объявлен в `backend/app/routers/auth.py` (`_client_key` берёт реальный IP из `X-Forwarded-For` / `X-Real-IP`). Актуальные лимиты:

- `POST /api/interview/start` — `10/minute`
- `POST /api/interview/answer` — `25/minute`
- `GET /api/interview/{id}/report` — `10/minute`
- `POST /api/auth/register` — `5/minute`
- `POST /api/auth/login` — `5/minute`
- `POST /api/auth/skills` — `10/minute`
- `POST /api/auth/upload-avatar` — `10/minute`
- `POST /api/auth/upload-image` — `10/minute`

### 7. SaaS, биллинг и верификации

Тарифы (`config.Settings.PLANS`):

- `start`: 15 000 ₽/мес, 50 верификаций, 5 000 токенов
- `pro`: 30 000 ₽/мес, 200 верификаций, 20 000 токенов
- `enterprise`: 80 000 ₽/мес, безлимит (`None`)

- `ENFORCE_LIMITS` по умолчанию `false` (режим миграции). В продакшене должен быть `true`.
- При `ENFORCE_LIMITS=true` `POST /api/billing/subscribe` и `POST /api/billing/topup` возвращают `402` (оплата через ЮKassa пока не подключена). В dev при `false` оплата эмулируется.
- Верификации:
    - `POST /api/company/request-verification` при включённых лимитах резервирует 1 кредит и создаёт `VerificationRequest(reserved_credit=True)`;
    - `POST /api/admin/approve/{id}` не списывает повторно зарезервированный кредит; если заявка не резервировала кредит — списывает 1 у компании;
    - `POST /api/admin/reject/{id}` возвращает зарезервированный кредит и банит разработчика;
    - заявки, созданные из `/auth/skills`, имеют `reserved_credit=False`.
- `POST /api/company/hire/{developer_id}` списывает токены по грейду: Junior 100, Middle 200, Senior 350, Enterprise — 0/безлимит; создаёт/переиспользует `Conversation`.
- `POST /api/chat/start`: Enterprise создаёт чат без списания токенов; для остальных компаний требуется `hire` (иначе `402`); разработчик начать новый чат не может.

### 8. Лента и гайды

- `GET /api/feed/stack?stack=...&limit=...` — RSS/Atom источники по стеку, кэш 72 часа в `stack_feed`, ИИ только ранжирует/пересказывает.
- Нормализация: `data` → `data / ml`, `analytics`/`data analyst` → `data / ml`, `mobile (ios/android)` → `mobile`, `devops / sre` → `devops`.
- `GET /api/feed/guides` — материалы под оси с баллом < 75; читает `user.skills_data` (компетенции/пробелы), кэш 30 дней.
- `POST /api/feed/refresh` — только admin, принудительное обновление.

### 9. Античит и фронтенд собеседования

`Verum_Test_Skills/frontend_skills/src/pages/Interview.tsx`:

- `DISABLE_ANTICHEAT = false` в проде (флаг позволяет отключить античит в тестовом режиме);
- блокировка копирования/выделения/перетаскивания;
- потеря фокуса дольше ~250 мс → `___TAB_SWITCH_FAIL___` / прерывание;
- запись видео через `MediaRecorder` (VP8/Opus, ~600 kbps видео, ~64 kbps аудио), загрузка через `/api/media/upload?interview_id=...`;
- при отказе/прерывании попытка учитывается сразу, при 3 отказах ставится `blocked_until` на 180 дней.

### 10. Логи backend

Ключевые маркеры:

- `🎯 stage=… topic=…` — тема вопроса
- `✅ stage=… q_len=… code_len=… ref_len=…` — успешная генерация
- `⚠️ attempt N: …` — причина перегенерации (пустой эталон, код-огрызок, устаревший API, повтор темы)
- `ℹ️ score из rubric (нормировка): …` — балл из нормированной рубрики
- `❌ Генерация stage=… не удалась после 7 попыток: …` — исчерпаны попытки, возвращается `503`

## Актуальные исправления backend (21.12.2026)

- **Регистрация**: запрещена роль `admin` через публичный `/api/auth/register`.
- **GitHub OAuth**: role-sanitize, обязательный валидный `state`, выбор только verified email.
- **`/api/auth/skills`**: обязательный `interview_id`, проверка владельца и `finished`, серверный пересчёт баллов/грейда/компетенций, метаданные берутся из интервью.
- **Биллинг**: `topup` заблокирован при `ENFORCE_LIMITS=true`, добавлена валидация отрицательных значений.
- **Верификации**: устранено двойное списание; approve/reject корректно работают с `reserved_credit`; refund при reject; `VerificationRequest.reserved_credit` default = `False`.
- **Enterprise-чат**: исправлен `TypeError` при `tokens=None`; Enterprise создаёт чат без списания.
- **Интервью**: отказ по `score <= 15` и abort сразу фиксируют попытку/статус/блокировку; добавлен маркер в `pending_skills_data`, чтобы `/auth/skills` не инкрементировал попытку повторно; добавлены rate-limit на `/start` и `/report`.
- **Качество вопросов**: валидаторы повторов темы/смысла, устаревших API, сложности для Junior и минимальной сложности для Middle/Senior, релевантности библиотеке работают на каждой попытке; статические fallback-вопросы/код больше не используются (при исчерпании попыток — `503`).
- **JSON**: усилен `_parse_json()` (фенсы, комментарии, обрезка, переносы, `raw_decode`, извлечение полей), добавлены LLM-repair и строгий `_ask_json()` с ретраями/валидацией.
- **Профиль после интервью**: `build_final_report()` формирует отчёт и `skill_comments`/`top_strengths`/`top_gaps`/`ai_resume` на сервере без заглушек; `/report` и `/auth/skills` используют один и тот же кэшируемый серверный профиль.
- **БД**: `init_db()` при старте приложения для обоих `Base`; `create_admin.py` также инициализирует схему; добавлена `003_sync_models.sql`.
- **Гайды**: `guides_catalog.get_guides` использует `user.skills_data` (ранее читал несуществующий `user.skills`).
- **Лента**: добавлен алиас `data` → `data / ml`; лента Data/ML теперь не пустая.
- **`parse-job` fallback**: возвращает `"stack": "frontend"` и `"language": "ts"` в едином формате.

## Доступы и команды

### Локальная разработка

```bash
cd /home/camelcase/GitHubProjs/Verum

# Backend
cd backend && python -m uvicorn app.main:app --reload --port 8000

# Приложение собеседования
cd Verum_Test_Skills/frontend_skills && npm run dev

# Основной портал
cd verum && npm run dev
```

### Продакшен

```bash
ssh root@130.49.149.109
cd /root/Verum
docker compose -f docker-compose.prod.yml up -d --build backend
```

Деплой из репозитория:

```bash
git push
ssh root@130.49.149.109 "cd /root/Verum && git pull --ff-only && docker compose -f docker-compose.prod.yml up -d --build backend"
```

### Миграции на существующей БД

```bash
docker exec -i verum_db psql -U verum_user -d verum_db < backend/migrations/003_sync_models.sql
```

### Администратор

```bash
cd backend && python create_admin.py <email> <password>
```

## Важные особенности и правила разработки

- Приложение FastAPI находится в `backend/app/main.py`; запуск из `backend/`: `uvicorn app.main:app`.
- Не путать таблицу `turns` (ответы интервью) с `interview_turns` — такой таблицы нет.
- Лимитер — в `backend/app/routers/auth.py`, не в `backend/app/auth.py`.
- `ENFORCE_LIMITS=false` — только dev-режим эмуляции оплаты; в продакшене должно быть `true`.
- `SECURE_COOKIES=true` по умолчанию; для локального HTTP OAuth может понадобиться `SECURE_COOKIES=false`.
- Для нового языка/стека обычно нужно обновить:
    - `interview_topics.py` (`MODERN`, `_FAMILY`);
    - `routers/catalog.py` (`STACKS`, языки/библиотеки);
    - `routers/company.py` (`_LANG_ALIASES`, `_LANGS_BY_STACK`, `_STACK_ALIASES`);
    - фронтенд-константы в `CreateJobModal.tsx` и `Landing.tsx` (тест).
- Для изменения логики оценки — `prompts.py` (`SYSTEM_EVALUATOR_RUBRICS`, `SYSTEM_EVALUATOR_BASE`) и `interview_analytics.py`.
- Для нового валидатора генерации — `_generate_pure_question()` в `interview_agents.py`.
- Для UI теста — `Verum_Test_Skills/frontend_skills/src/`; для портала — `verum/src/`.
- Тестовый аккаунт: `id 104` (SMTP настроен в `backend/.env`, `mail.verumskills.ru`).
- Готовых автотестов в проекте нет; базовая проверка backend:
    ```bash
    cd backend && python -m compileall -q app
    cd /tmp && PYTHONPATH=/home/camelcase/GitHubProjs/Verum/backend /home/camelcase/GitHubProjs/Verum/backend/.venv/bin/python -c "import app.main as m; print(len(m.app.routes))"
    ```

## Дизайн-система портала (редизайн лендинга, 21.12.2026)

Источник токенов: `verum/src/index.css` (CSS-переменные) и `verum/tailwind.config.js`. Использовать **только** эти цвета, новых оттенков не добавлять.

### Цветовые токены (light — тема по умолчанию)

| Токен                        | HEX                   | Роль                              |
| ---------------------------- | --------------------- | --------------------------------- |
| `--bg`                       | `#f4f2ee`             | Основной фон (тёплый беж)         |
| `--bg-2`                     | `#edeae4`             | Фон второй полосы                 |
| `--surface`                  | `#fbfaf7`             | Поверхность карточек/секций       |
| `--surface-2`                | `#f6f4f0`             | Приглушённая поверхность          |
| `--surface-3`                | `#eeece5`             | Глубокая поверхность              |
| `--ink`                      | `#17171a`             | Основной текст                    |
| `--ink-2`                    | `#56575d`             | Вторичный текст                   |
| `--ink-3`                    | `#8e8f95`             | Третичный/подписи                 |
| `--ink-4`                    | `#b6b5b1`             | Приглушённые подписи              |
| `--line`                     | `#e4e1db`             | Тонкие разделители (1px)          |
| `--line-2`                   | `#d5d1c9`             | Разделители потемнее              |
| `--accent`                   | `#1e4d3a`             | Акцент — тёмно-зелёный (основной) |
| `--accent-2`                 | `#2a6a4f`             | Акцент hover                      |
| `--accent-3`                 | `#3d8a68`             | Светлее акцента                   |
| `--accent-soft`              | `#e6efe9`             | Зелёная подложка                  |
| `--accent-line`              | `#c3d8cb`             | Зелёная линия                     |
| `--warn` / `--warn-soft`     | `#b8451f` / `#fbeee8` | Терракотовый предупреждений       |
| `--amber` / `--amber-soft`   | `#8a6516` / `#f7f0dd` | Янтарный                          |
| `--blue` / `--blue-soft`     | `#2a4f7a` / `#e8eef6` | Синий                             |
| `--violet` / `--violet-soft` | `#4a3a8a` / `#ede9f7` | Фиолетовый                        |

### Dark-тема (`[data-theme="dark"]`)

`--bg #15181c`, `--surface #1e2329`, `--ink #f3f6f8`, `--line #343c45`, `--accent #3d8a68`. Все компоненты обязаны работать на CSS-переменных, без хардкода hex.

### Тематика и типографика

Тема: технический скрининг разработчиков через ИИ-интервью. Тон — инженерный, строгий, «швейцарская» точность.

- Основной шрифт: self-hosted **Helvetica** (`/public/fonts/`, `--font-sans`).
- Моноширинный: **JetBrains Mono** — только технические подписи, индексы, метаданные.
- Контраст: крупная акцидентная типографика заголовков + мелкие технические подписи.

### Жёсткие правила вёрстки (нарушать запрещено)

1. Скругления: `0px`, максимум `4–6px`. Запрещены `rounded-2xl/3xl/full` на блоках, «пузырчатые» карточки.
2. Разделители: `1px solid var(--line)`. Структура строится линиями и сеткой, а не тенями.
3. Запрещены: градиентные заливки текста/кнопок/фонов, неоновые свечения (glow), блобы, glassmorphism с blur, «летающие» карточки с жирными тенями, одинаковые сетки 3+ плашек с иконками.
4. Сетка: модульная/швейцарская, контейнер `max-w-[1240px]`, видимые тонкие линии, асимметрия допустима и желательна.
5. Технические индексы (`01 /`, метаданные, моноширинные подписи) — только там, где контент реально нумерован/последователен (шаги, этапы).
6. Поверхности плоские и матовые: `--surface*`, без blur и параллакс-стёкла.
7. Кнопки: прямоугольные, `border-radius ≤ 4px`, фон `--accent` → hover `--accent-2`; вторичная — `1px border --line` на `--surface`.
8. Адаптивность проверять на 1440px и 390px.
9. Сохранять весь существующий текст, офферы, CTA и функционал лендинга без изменений смысла.

### Движение (GSAP + Lenis)

- Плавный скролл: `lenis`, связанный с `gsap`/`ScrollTrigger` (единый raf-tick).
- Кривая: `cubic-bezier(0.16, 1, 0.3, 1)` (expo-out). Без bounce/отскоков/дёрганий.
- Заголовки: построчное появление из-под маски (`overflow: hidden` + transform/clip-path).
- Линии-разделители: отрисовка `scaleX 0→1` при скролле (ScrollTrigger).
- Параллакс: плавный, только `transform`, малые амплитуды.
- Уважать `prefers-reduced-motion`: без анимаций, контент сразу виден.

### 3D-сцена (hero, React Three Fiber)

- Стек: `three`, `@react-three/fiber`, `@react-three/drei`, `@types/three`.
- Загрузчик пробует `/models/scene.glb`; при отсутствии — процедурный объект на `MeshPhysicalMaterial` строго в палитре (`--accent*`, ink, line).
- Свет: студийный — directional key + rim (контровой). Без HDR-библиотек и цветных point-light.
- Реакция на курсор: лерп-демпфирование (~0.05–0.08), без рывков; трансформы камеры/объекта при скролле через ScrollTrigger.
- Canvas: `dpr={[1, 2]}`, без postprocessing-свечения; фон прозрачный или `--bg`.

### Структура лендинга (сохранить полностью)

`verum/src/pages/Landing.tsx`: Hero (заголовок «Нанимайте только проверенных разработчиков», подзаголовок про ИИ-интервью/античит/видео, CTA «Нанять» + «Я разработчик», 3 мини-метрики 70% / 3 дня / 45 мин) → StackStrip (стек-чипы) → RolePicker («Кому это нужно»: компания/разработчик) → ветка компании: MetricsSection (4 метрики с раскрытием «Откуда цифра»: 70%, 3 дня, 80%, 1.5 млн ₽) → StepsSection (4 шага sticky) → CompetenciesSection (5 компетенций, радар) → PricingSection (Start 15 000 ₽ / Pro 30 000 ₽ / Enterprise 80 000 ₽) → MethodsSection (2 способа + калькулятор найма + 7 осей матчинга) → WhySection (6 причин) → ветка разработчика: StagesSection (3 этапа: 5+3+2 вопроса) → CompetenciesSection → DevResultsSection (6 результатов) → DevCtaSection → FinalCta (адаптивный под выбранную роль).
