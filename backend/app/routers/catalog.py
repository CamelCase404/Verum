from fastapi import APIRouter

from ..schemas import CatalogOption, CatalogResponse, LanguageOption, StackOption

router = APIRouter(prefix="/api", tags=["catalog"])


def _opt(id: str, name: str, icon: str, description: str) -> CatalogOption:
    return CatalogOption(id=id, name=name, icon=icon, description=description)


def _lang(
    id: str,
    name: str,
    icon: str,
    description: str,
    libraries: list[CatalogOption] | None = None,
) -> LanguageOption:
    return LanguageOption(
        id=id, name=name, icon=icon, description=description, libraries=libraries or []
    )


LEVELS = [
    _opt(
        "junior",
        "Junior",
        "Seedling",
        "Анализ портфолио: базовые знания, обучаемость, аккуратность в коде.",
    ),
    _opt(
        "middle",
        "Middle",
        "Sprout",
        "Портфолио + собеседование: самостоятельные решения, архитектура, trade-offs.",
    ),
    _opt(
        "senior",
        "Senior",
        "TreeDeciduous",
        "Портфолио + собеседование + проект: системное мышление, влияние на команду.",
    ),
]

# ── Общие наборы языков: Frontend и Backend переиспользуются в Fullstack ──
_WEB_LIBS = [
    _opt("react", "React", "Atom", "Библиотека UI"),
    _opt("vue", "Vue", "Hexagon", "Прогрессивный фреймворк"),
    _opt("angular", "Angular", "Shield", "Корпоративный фреймворк"),
    _opt("next", "Next.js", "Layers", "SSR/SSG для React"),
]

_FRONTEND_LANGS = [
    _lang("js", "JavaScript", "Braces", "Базовый язык веба", _WEB_LIBS),
    _lang("ts", "TypeScript", "FileCode2", "Типизированный JS", _WEB_LIBS),
]

_BACKEND_LANGS = [
    _lang(
        "python",
        "Python",
        "FileCode2",
        "Универсальный язык",
        [
            _opt("django", "Django", "Boxes", "Batteries-included"),
            _opt("fastapi", "FastAPI", "Zap", "Асинхронный Python-фреймворк"),
            _opt("flask", "Flask", "Coffee", "Минималистичный фреймворк"),
        ],
    ),
    _lang(
        "node",
        "Node.js",
        "Hexagon",
        "JS на сервере",
        [
            _opt("express", "Express", "Zap", "Минималистичный фреймворк"),
            _opt("nestjs", "NestJS", "Boxes", "Структурированный фреймворк"),
        ],
    ),
    _lang(
        "go",
        "Go",
        "Rabbit",
        "Компилируемый, быстрый",
        [
            _opt("gin", "Gin", "Zap", "Быстрый роутер"),
            _opt("fiber", "Fiber", "Layers", "Express-подобный фреймворк"),
        ],
    ),
    _lang(
        "java",
        "Java",
        "Coffee",
        "JVM-стек",
        [_opt("spring", "Spring Boot", "Sprout", "Корпоративный стандарт")],
    ),
    _lang(
        "csharp",
        "C#",
        "Hash",
        ".NET-стек",
        [_opt("aspnet", "ASP.NET Core", "Server", "Веб-фреймворк от Microsoft")],
    ),
    _lang(
        "php",
        "PHP",
        "Code2",
        "Язык для веба",
        [
            _opt("laravel", "Laravel", "Boxes", "Популярный фреймворк"),
            _opt("symfony", "Symfony", "Layers", "Набор компонентов"),
        ],
    ),
]

STACKS = [
    StackOption(
        id="frontend",
        name="Frontend",
        icon="Monitor",
        description="Клиентская веб-разработка",
        languages=_FRONTEND_LANGS,
        max_languages=4,
        max_libraries=3,
        library_required=True,
    ),
    StackOption(
        id="backend",
        name="Backend",
        icon="Server",
        description="Серверная разработка",
        languages=_BACKEND_LANGS,
        max_languages=4,
        max_libraries=3,
        library_required=True,
    ),
    StackOption(
        id="fullstack",
        name="Fullstack",
        icon="Layers",
        description="Клиент и сервер: широкий выбор языков",
        languages=_FRONTEND_LANGS + _BACKEND_LANGS,
        max_languages=4,
        max_libraries=3,
        library_required=False,
    ),
    StackOption(
        id="mobile",
        name="Mobile",
        icon="Smartphone",
        description="Мобильная разработка: одна платформа",
        languages=[
            _lang(
                "swift",
                "Swift (iOS)",
                "Code2",
                "Нативный iOS",
                [
                    _opt("swiftui", "SwiftUI", "LayoutGrid", "Декларативный UI"),
                    _opt("uikit", "UIKit", "Layers", "Классический UI"),
                ],
            ),
            _lang(
                "kotlin",
                "Kotlin (Android)",
                "Code2",
                "Нативный Android",
                [_opt("compose", "Jetpack Compose", "LayoutGrid", "Декларативный UI")],
            ),
            _lang(
                "js",
                "React Native",
                "Atom",
                "Кроссплатформенный JS",
                [_opt("rn", "React Native", "Layers", "Мобильный UI")],
            ),
        ],
        max_languages=1,
        max_libraries=3,
        library_required=True,
    ),
    StackOption(
        id="gamedev",
        name="GameDev",
        icon="Gamepad2",
        description="Разработка игр: один движок",
        languages=[
            _lang(
                "csharp",
                "C# (Unity)",
                "Hash",
                "Язык для Unity",
                [_opt("unity", "Unity", "Gamepad2", "Кроссплатформенный движок")],
            ),
            _lang(
                "cpp",
                "C++ (Unreal)",
                "Boxes",
                "Язык для Unreal",
                [_opt("unreal", "Unreal Engine", "Boxes", "AAA-движок")],
            ),
            _lang(
                "gdscript",
                "GDScript (Godot)",
                "Gamepad2",
                "Язык для Godot",
                [_opt("godot", "Godot", "Gamepad2", "Открытый движок")],
            ),
        ],
        max_languages=1,
        max_libraries=3,
        library_required=True,
    ),
    StackOption(
        id="data",
        name="Data / ML",
        icon="Brain",
        description="Анализ данных и ML",
        languages=[
            _lang(
                "python",
                "Python",
                "FileCode2",
                "Основной язык ML",
                [
                    _opt("pandas", "Pandas", "Table", "Табличные данные"),
                    _opt("pytorch", "PyTorch", "Flame", "DL-фреймворк"),
                    _opt("tensorflow", "TensorFlow", "Brain", "DL-фреймворк"),
                ],
            ),
            _lang("sql", "SQL", "Table", "Запросы к данным"),
            _lang(
                "r",
                "R",
                "BarChart",
                "Статистика",
                [_opt("tidyverse", "Tidyverse", "Layers", "Набор пакетов для R")],
            ),
        ],
        max_languages=3,
        max_libraries=3,
        library_required=True,
    ),
    StackOption(
        id="devops",
        name="DevOps / SRE",
        icon="Cloud",
        description="Инфраструктура",
        languages=[
            _lang("docker", "Docker", "Box", "Контейнеризация"),
            _lang("k8s", "Kubernetes", "Ship", "Оркестрация"),
            _lang("terraform", "Terraform", "Box", "IaC"),
            _lang("ansible", "Ansible", "Terminal", "Конфигурации"),
            _lang("bash", "Bash", "Terminal", "Скрипты"),
        ],
        max_languages=4,
        max_libraries=0,
        library_required=False,
    ),
    StackOption(
        id="analytics",
        name="Data Analyst",
        icon="BarChart",
        description="Аналитика данных: SQL, метрики, A/B-тесты, отчётность",
        languages=[
            _lang(
                "sql",
                "SQL",
                "Table",
                "Запросы, агрегации, оконные функции",
                libraries=[
                    _opt("postgres", "PostgreSQL", "Boxes", "Реляционная СУБД"),
                    _opt("clickhouse", "ClickHouse", "Flame", "OLAP-СУБД"),
                ],
            ),
            _lang(
                "python",
                "Python",
                "FileCode2",
                "Анализ и автоматизация",
                libraries=[
                    _opt("pandas", "Pandas", "Table", "Табличные данные"),
                    _opt("numpy", "NumPy", "Braces", "Числовые вычисления"),
                ],
            ),
        ],
        max_languages=2,
        max_libraries=3,
        library_required=True,
    ),
]


@router.get("/catalog", response_model=CatalogResponse)
def catalog() -> CatalogResponse:
    return CatalogResponse(levels=LEVELS, stacks=STACKS)
