import os

from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))


class Settings:
    SECRET_KEY: str = os.getenv("SECRET_KEY", "")
    _is_prod = os.getenv("ENV", "").lower() == "production"

    # Известные слабые/дефолтные ключи из репозитория — в продакшене недопустимы:
    # по ним можно форжить JWT (HS256) от любого пользователя, включая admin.
    _WEAK_KEYS = {
        "verum-super-secret-key-change-in-prod-1234567890",
        "super_secret_key_change_me_in_production",
        "generate_random_string_here",
        "secret",
        "change_me",
    }
    if not SECRET_KEY:
        if _is_prod:
            raise ValueError("SECRET_KEY обязателен в продакшене (>=32 символа).")
        import secrets

        SECRET_KEY = secrets.token_urlsafe(32)
        print(
            "⚠️ WARNING: SECRET_KEY не задан, сгенерирован временный (только для разработки)."
        )
    if _is_prod and len(SECRET_KEY) < 32:
        raise ValueError("SECRET_KEY должен быть >=32 символов в продакшене.")
    if _is_prod and SECRET_KEY.lower() in _WEAK_KEYS:
        raise ValueError(
            "SECRET_KEY из чёрного списка слабых значений (утёк в репозиторий). "
            'Сгенерируйте новый: python -c "import secrets; print(secrets.token_urlsafe(48))"'
        )

    GIGACHAT_CREDENTIALS: str = os.getenv("GIGACHAT_CREDENTIALS", "")
    GIGACHAT_SCOPE: str = os.getenv("GIGACHAT_SCOPE", "GIGACHAT_API_PERS")
    GIGACHAT_BASE_URL: str = os.getenv(
        "GIGACHAT_BASE_URL", "https://gigachat.devices.sberbank.ru/api/v1"
    )
    GIGACHAT_MODEL: str = os.getenv("GIGACHAT_MODEL", "GigaChat")
    SMTP_HOST: str = os.getenv("SMTP_HOST", "smtp.yandex.ru")
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "465"))
    SMTP_USER: str = os.getenv("SMTP_USER", "")
    SMTP_PASSWORD: str = os.getenv("SMTP_PASSWORD", "")

    BACKEND_URL: str = os.getenv("BACKEND_URL", "https://api.verumskills.ru")
    FRONTEND_URL: str = os.getenv("FRONTEND_URL", "https://verumskills.ru")

    GIGACHAT_VERIFY_SSL: bool = (
        os.getenv("GIGACHAT_VERIFY_SSL", "false").lower() == "true"
    )

    # Secure-cookie для OAuth-сессии. В проде за HTTPS → SECURE_COOKIES=true в .env
    SECURE_COOKIES: bool = os.getenv("SECURE_COOKIES", "true").lower() == "true"

    # SaaS-модель (Q3 = чат с нейросетью)
    # По умолчанию лимиты ВКЛЮЧЕНЫ (иначе /subscribe и /topup эмулируют оплату —
    # бесплатный Enterprise/токены). Отключение — только явным ENFORCE_LIMITS=false
    # вне production (dev-режим эмуляции оплаты).
    ENFORCE_LIMITS: bool = (
        os.getenv("ENFORCE_LIMITS", "false" if not _is_prod else "true").lower()
        == "true"
    )

    PLANS: dict = {
        "start": {
            "name": "Start",
            "price_month": 15000,
            "verifications_per_month": 50,
            "tokens_per_month": 5000,
            "features": [
                "50 тестов в месяц",
                "5 000 токенов для доступа к базе",
                "Базовый античит-контроль",
                "Доступ к базе верифицированных",
            ],
        },
        "pro": {
            "name": "Pro",
            "price_month": 30000,
            "verifications_per_month": 200,
            "tokens_per_month": 20000,
            "features": [
                "200 тестов в месяц",
                "20 000 токенов",
                "Приоритетная поддержка",
                "Расширенная аналитика",
            ],
        },
        "enterprise": {
            "name": "Enterprise",
            "price_month": 80000,
            "verifications_per_month": None,
            "tokens_per_month": None,
            "features": [
                "Безлимитные тесты",
                "Безлимит токенов",
                "Выделенный менеджер",
                "SLA и кастомные интеграции",
            ],
        },
    }

    # портал verum (5174) + интервью (5173) + запас 3000
    CORS_ORIGINS: list[str] = [
        o.strip()
        for o in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:3000,http://localhost:5173,http://localhost:5174,"
            "http://127.0.0.1:3000,http://127.0.0.1:5173,http://127.0.0.1:5174,"
            "https://verumskills.ru,https://test.verumskills.ru,https://api.verumskills.ru",
        ).split(",")
        if o.strip()
    ]


settings = Settings()
