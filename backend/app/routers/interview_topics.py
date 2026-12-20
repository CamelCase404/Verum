"""Актуальность стека и ротация областей вопросов.

Области — это ТОЛЬКО названия зон проверки. Примеров формулировок,
готовых вопросов и образцов кода здесь нет намеренно.
"""
from __future__ import annotations

import re

# ── Актуальные версии и запрещённое легаси ───────────────────────────
MODERN: dict[str, dict] = {
    "csharp": {
        "target": ".NET 8/9, C# 12+, ASP.NET Core актуальной версии, EF Core актуальной версии",
        "require": (
            "Minimal Hosting: WebApplication.CreateBuilder и единый Program.cs; "
            "IWebHostEnvironment; AddScoped/AddSingleton/AddTransient; "
            "async/await и CancellationToken; Minimal API или контроллеры ASP.NET Core"
        ),
        "forbid": (
            "Startup.cs", "ConfigureServices", "IApplicationBuilder app",
            "IHostingEnvironment", "IApplicationLifetime", "WebHost.CreateDefaultBuilder",
            "HttpException", "ExceptionHandlerAttribute", "HandleErrorAttribute",
            'Session["', "HttpContext.Current", "System.Web", "Global.asax",
            "WebApiConfig", "HttpConfiguration", "ApiController", "BinaryFormatter",
        ),
    },
    "python": {
        "target": "Python 3.12+, FastAPI актуальной версии, SQLAlchemy 2.x, Pydantic v2",
        "require": (
            "lifespan вместо on_event; select() и Session.execute в SQLAlchemy 2.x; "
            "Annotated-зависимости Depends; async def и await; model_validate в Pydantic v2"
        ),
        "forbid": (
            "@app.on_event", "sqlalchemy.ext.declarative", ".query(", "engine.execute",
            "asyncio.coroutine", "@asyncio.coroutine", "loop.run_until_complete",
            "from pydantic import BaseSettings", ".dict()", ".parse_obj(",
        ),
    },
    "ts": {
        "target": "Node.js 20+/22, TypeScript 5+, ESM, актуальные Express/Nest/Next",
        "require": "express.json(); async/await; строгая типизация; актуальные API фреймворка",
        "forbid": ("new Buffer(", "fs.exists(", "require('request')", "app.configure(",
                   "bodyParser.json", "res.send(404)", "domain.create"),
    },
    "go": {
        "target": "Go 1.22+, актуальные gin/fiber/chi, database/sql или GORM v2",
        "require": "context.Context в запросах; errors.Is/As; явная обработка error",
        "forbid": ("ioutil.", "rand.Seed(", "grpc.WithInsecure", "interface{}"),
    },
    "java": {
        "target": "Java 21+, Spring Boot 3.x, jakarta.*",
        "require": "jakarta.persistence/jakarta.servlet; конструкторная инъекция; актуальные аннотации Spring",
        "forbid": ("javax.servlet", "javax.persistence", "WebSecurityConfigurerAdapter",
                   "AsyncRestTemplate", "new Date()"),
    },
}
MODERN["js"] = MODERN["ts"]
MODERN["node"] = MODERN["ts"]
MODERN["c#"] = MODERN["csharp"]
MODERN["cs"] = MODERN["csharp"]
MODERN["golang"] = MODERN["go"]
MODERN["kotlin"] = MODERN["java"]

_GENERIC = {
    "target": "актуальные стабильные версии языка и библиотек",
    "require": "только существующие в текущих версиях API",
    "forbid": (),
}


def _lang_key(language_id: str, library_id: str) -> str:
    raw = f"{language_id or ''} {library_id or ''}".lower()
    for key in ("csharp", "c#", "aspnet", "python", "fastapi", "django",
                "typescript", "ts", "node", "nestjs", "next", "js",
                "go", "gin", "fiber", "java", "kotlin", "spring"):
        if key in raw:
            return {"c#": "csharp", "aspnet": "csharp", "fastapi": "python",
                    "django": "python", "typescript": "ts", "node": "ts",
                    "nestjs": "ts", "next": "ts", "gin": "go", "fiber": "go",
                    "kotlin": "java", "spring": "java"}.get(key, key)
    return ""


def modern_block(language_id: str, library_id: str) -> str:
    m = MODERN.get(_lang_key(language_id, library_id), _GENERIC)
    lines = [f"Целевые версии: {m['target']}.", f"Обязательно опираться на: {m['require']}."]
    if m["forbid"]:
        lines.append("ЗАПРЕЩЕНО использовать (устарело или не существует): "
                     + ", ".join(m["forbid"]) + ".")
    return "\n".join(lines)


def obsolete_hits(text: str, language_id: str, library_id: str) -> list[str]:
    m = MODERN.get(_lang_key(language_id, library_id), _GENERIC)
    low = (text or "").lower()
    return [w for w in m["forbid"] if w.lower() in low]


# ── Области проверки: ротация гарантирует покрытие разных зон ────────
_AREAS: dict[str, dict[str, list[str]]] = {
    "csharp": {
        "base": [
            "Доступ к данным через EF Core",
            "Проектирование REST-эндпоинтов и валидация входных DTO",
            "Асинхронность: async/await и CancellationToken",
            "Внедрение зависимостей и времена жизни сервисов",
            "HTTP-конвейер ASP.NET Core",
            "Конфигурация и IOptions",
            "Логирование и структурные логи",
            "Обработка ошибок и статус-коды ответа",
            "Кэширование ответов и его инвалидация",
            "Фоновая задача и её корректная отмена",
        ],
        "hard": [
            "Транзакции и конкурентный доступ к данным",
            "Поведение под нагрузкой и пулы соединений",
            "Идемпотентность и повторная доставка",
            "Наблюдаемость: метрики и трассировка",
        ],
    },
    "python": {
        "base": [
            "Доступ к данным через SQLAlchemy",
            "Проектирование REST-эндпоинтов и валидация схем",
            "Асинхронность: async/await и блокирующие вызовы",
            "Внедрение зависимостей FastAPI",
            "Middleware и жизненный цикл приложения",
            "Настройки и конфигурация",
            "Логирование и структурные логи",
            "Обработка ошибок и статус-коды ответа",
            "Кэширование ответов",
            "Фоновые задачи",
        ],
        "hard": ["Транзакции и конкурентный доступ", "Поведение под нагрузкой",
                 "Идемпотентность обработчиков", "Наблюдаемость"],
    },
    "ts": {
        "base": [
            "Доступ к данным и запросы к БД",
            "Проектирование REST-эндпоинтов и валидация входа",
            "Асинхронность: промисы и обработка отказов",
            "Внедрение зависимостей и области видимости",
            "Middleware и порядок обработчиков",
            "Конфигурация и переменные окружения",
            "Логирование",
            "Обработка ошибок и статус-коды ответа",
            "Кэширование ответов",
            "Фоновые задачи и таймеры",
        ],
        "hard": ["Транзакции и конкурентный доступ", "Поведение под нагрузкой",
                 "Идемпотентность обработчиков", "Наблюдаемость"],
    },
    "go": {
        "base": [
            "Доступ к данным и работа с БД",
            "Проектирование REST-эндпоинтов и валидация входа",
            "Горутины, каналы и context.Context",
            "Явная обработка ошибок",
            "Middleware и порядок обработчиков",
            "Конфигурация",
            "Логирование",
            "Статус-коды ответа",
            "Кэширование",
            "Фоновые воркеры и отмена",
        ],
        "hard": ["Конкурентный доступ к общим данным", "Поведение под нагрузкой",
                 "Идемпотентность обработчиков", "Наблюдаемость"],
    },
    "java": {
        "base": [
            "Доступ к данным через JPA",
            "Проектирование REST-эндпоинтов и валидация входа",
            "Асинхронность и пулы потоков",
            "Внедрение зависимостей и области видимости бинов",
            "Фильтры и порядок обработчиков",
            "Конфигурация и профили",
            "Логирование",
            "Обработка ошибок и статус-коды ответа",
            "Кэширование",
            "Фоновые задачи",
        ],
        "hard": ["Транзакции и конкурентный доступ", "Поведение под нагрузкой",
                 "Идемпотентность обработчиков", "Наблюдаемость"],
    },
}
_AREAS["js"] = _AREAS["ts"]
_AREAS["node"] = _AREAS["ts"]


def pick_area(stack_id: str, language_id: str, library_id: str,
              level: str, index: int, covered: list[str]) -> str:
    key = _lang_key(language_id, library_id)
    pool = _AREAS.get(key)
    if not pool:
        return "Прикладной механизм выбранной библиотеки"
    areas = list(pool["base"])
    if (level or "").lower() in ("middle", "senior"):
        areas += pool["hard"]
    used = {c.strip().lower() for c in (covered or []) if c}
    order = [areas[(index + i) % len(areas)] for i in range(len(areas))]
    for a in order:
        if a.lower() not in used:
            return a
    return order[0]


# ── Чистка текста задания от служебных полей ─────────────────────────
_LEAK = re.compile(
    r'["\']?\s*(topic|reference_answer|chosen_domain|code|rubric|total_score|feedback)'
    r'\s*["\']?\s*[:=]', re.I)


def sanitize_question(text: str) -> str:
    t = (text or "").replace("\\n", "\n").strip()
    m = _LEAK.search(t)
    if m and m.start() > 40:
        t = t[:m.start()]
    t = re.sub(r'^\s*\{\s*["\']?question["\']?\s*:\s*["\']?', "", t)
    t = t.strip().rstrip(",;").strip().strip('"\'{}').strip()
    return t
