"""Актуальность стека и запрет повторов.

Здесь НЕТ списков тем, НЕТ примеров формулировок, НЕТ перечня «что использовать».
Есть только: целевые версии, запрещённое легаси, требование новой области
и проверка повтора темы. Содержание придумывает модель.
"""

from __future__ import annotations

import re

_FAMILY = {
    "csharp": "csharp",
    "cs": "csharp",
    "c#": "csharp",
    "aspnet": "csharp",
    "dotnet": "csharp",
    "ef": "csharp",
    "efcore": "csharp",
    "python": "python",
    "py": "python",
    "fastapi": "python",
    "django": "python",
    "flask": "python",
    "pandas": "python",
    "numpy": "python",
    "pytorch": "python",
    "tensorflow": "python",
    "sklearn": "python",
    "ts": "js",
    "typescript": "js",
    "js": "js",
    "javascript": "js",
    "node": "js",
    "nodejs": "js",
    "express": "js",
    "nestjs": "js",
    "next": "js",
    "nextjs": "js",
    "react": "js",
    "vue": "js",
    "angular": "js",
    "svelte": "js",
    "rn": "js",
    "reactnative": "js",
    "go": "go",
    "golang": "go",
    "gin": "go",
    "fiber": "go",
    "chi": "go",
    "java": "java",
    "spring": "java",
    "kotlin": "kotlin",
    "compose": "kotlin",
    "coroutines": "kotlin",
    "swift": "swift",
    "swiftui": "swift",
    "uikit": "swift",
    "combine": "swift",
    "objc": "swift",
    "dart": "dart",
    "flutter": "dart",
    "php": "php",
    "laravel": "php",
    "symfony": "php",
    "ruby": "ruby",
    "rails": "ruby",
    "rust": "rust",
    "cpp": "cpp",
    "cplusplus": "cpp",
    "c++": "cpp",
    "r": "r",
    "tidyverse": "r",
    "sql": "sql",
    "postgres": "sql",
    "postgresql": "sql",
    "clickhouse": "sql",
    "mysql": "sql",
    "powerbi": "bi",
    "dax": "bi",
    "tableau": "bi",
    "unity": "unity",
    "unreal": "unreal",
    "godot": "godot",
    "gdscript": "godot",
    "docker": "docker",
    "k8s": "k8s",
    "kubernetes": "k8s",
    "terraform": "terraform",
    "ansible": "ansible",
    "bash": "bash",
    "html": "web",
    "css": "web",
}


def _family(language_id: str, library_id: str) -> str:
    raw = f"{language_id or ''} {library_id or ''}".lower()
    for t in re.split(r"[^a-z0-9#+]+", raw):
        if t in _FAMILY:
            return _FAMILY[t]
    for key, fam in _FAMILY.items():
        if key and key in raw:
            return fam
    return ""


# Только версии и запреты. Никаких «обязательно используй метод X».
MODERN: dict[str, dict] = {
    "csharp": {
        "target": ".NET 8/9/10, C# 12+, ASP.NET Core и EF Core актуальных версий",
        "forbid": (
            "Startup.cs",
            "ConfigureServices",
            "IHostingEnvironment",
            "IApplicationLifetime",
            "WebHost.CreateDefaultBuilder",
            "HttpException",
            "ExceptionHandlerAttribute",
            "HandleErrorAttribute",
            'Session["',
            "HttpContext.Current",
            "System.Web",
            "Global.asax",
            "WebApiConfig",
            "HttpConfiguration",
            "BinaryFormatter",
        ),
    },
    "python": {
        "target": "Python 3.12+, FastAPI/Django актуальных версий, SQLAlchemy 2.x, Pydantic v2",
        "forbid": (
            "@app.on_event",
            "sqlalchemy.ext.declarative",
            "engine.execute",
            "@asyncio.coroutine",
            "from pydantic import BaseSettings",
            ".parse_obj(",
        ),
    },
    "js": {
        "target": "Node.js 22+, TypeScript 5+, ESM, актуальные версии фреймворка",
        "forbid": (
            "new Buffer(",
            "fs.exists(",
            "require('request')",
            "app.configure(",
            "domain.create",
        ),
    },
    "go": {
        "target": "Go 1.22+, актуальные версии роутера и драйвера БД",
        "forbid": ("ioutil.", "rand.Seed(", "grpc.WithInsecure"),
    },
    "java": {
        "target": "Java 21+, Spring Boot 3.x, jakarta.*",
        "forbid": (
            "javax.servlet",
            "javax.persistence",
            "WebSecurityConfigurerAdapter",
            "AsyncRestTemplate",
        ),
    },
    "kotlin": {
        "target": "Kotlin 2.x, Jetpack Compose, актуальный AGP",
        "forbid": (
            "AsyncTask",
            "android.support.",
            "IntentService",
            "GlobalScope.launch",
        ),
    },
    "swift": {
        "target": "Swift 6, iOS 17+, Swift Concurrency",
        "forbid": ("UIAlertView", "UIWebView", "NSURLConnection"),
    },
    "dart": {
        "target": "Dart 3, Flutter 3.2x, null-safety",
        "forbid": ("RaisedButton", "FlatButton", "WillPopScope"),
    },
    "php": {
        "target": "PHP 8.3+, Laravel 11 / Symfony 7",
        "forbid": ("mysql_", "ereg(", "each(", "create_function"),
    },
    "ruby": {
        "target": "Ruby 3.3+, Rails 7.2+",
        "forbid": ("Fixnum", "Bignum", "URI.escape", "before_filter"),
    },
    "rust": {
        "target": "Rust edition 2021/2024, актуальные async-рантаймы",
        "forbid": ("try!", "std::sync::ONCE_INIT"),
    },
    "cpp": {"target": "C++20/23, RAII и STL", "forbid": ("auto_ptr", "gets(")},
    "r": {
        "target": "R 4.4+, актуальный tidyverse",
        "forbid": ("attach(", "stringsAsFactors"),
    },
    "sql": {
        "target": "PostgreSQL 16+ / ClickHouse 24+, оконные функции и планы",
        "forbid": (),
    },
    "bi": {
        "target": "актуальные Power BI / Tableau и семантическая модель",
        "forbid": (),
    },
    "unity": {
        "target": "Unity 6 LTS, актуальный Input System и рендер-пайплайн",
        "forbid": ("OnLevelWasLoaded", "Application.LoadLevel", "new WWW"),
    },
    "unreal": {"target": "Unreal Engine 5.4+, C++20, Enhanced Input", "forbid": ()},
    "godot": {
        "target": "Godot 4.x, GDScript 2",
        "forbid": ("yield(", "KinematicBody", "Spatial"),
    },
    "docker": {
        "target": "актуальный Docker/BuildKit, multi-stage",
        "forbid": ("MAINTAINER",),
    },
    "k8s": {
        "target": "Kubernetes 1.30+, apps/v1",
        "forbid": ("extensions/v1beta1", "apps/v1beta1", "networking.k8s.io/v1beta1"),
    },
    "terraform": {
        "target": "Terraform 1.7+/OpenTofu",
        "forbid": ('data "template_file"',),
    },
    "ansible": {
        "target": "Ansible 2.16+, collections",
        "forbid": ("include:", "sudo:"),
    },
    "bash": {"target": "bash 5+/POSIX, строгий режим", "forbid": ()},
    "web": {
        "target": "актуальные HTML/CSS, семантика и доступность",
        "forbid": ("<font", "bgcolor="),
    },
}

_GENERIC = {"target": "актуальные стабильные версии языка и библиотек", "forbid": ()}


def modern_block(language_id: str, library_id: str) -> str:
    m = MODERN.get(_family(language_id, library_id), _GENERIC)
    lines = [
        f"Целевые версии: {m['target']}.",
        "Опирайся только на API, существующий в этих версиях, и на современные идиомы языка.",
        "Конкретные механизмы выбираешь сам — перечня обязательных API нет.",
    ]
    if m["forbid"]:
        lines.append(
            "ЗАПРЕЩЕНО (удалено или устарело): " + ", ".join(m["forbid"]) + "."
        )
    return "\n".join(lines)


def obsolete_hits(text: str, language_id: str, library_id: str) -> list[str]:
    m = MODERN.get(_family(language_id, library_id), _GENERIC)
    low = (text or "").lower()
    return [w for w in m["forbid"] if w.lower() in low]


def area_directive(covered: list[str]) -> str:
    """Требование новой области. Тем не перечисляет — только запрещает повторы."""
    seen = [c.strip() for c in (covered or []) if c and c.strip()]
    if not seen:
        return (
            "Область проверки выбираешь сам из реального API библиотеки. "
            "Это первый вопрос: возьми базовый механизм, но не самый очевидный."
        )
    return (
        "Уже проверено: " + "; ".join(dict.fromkeys(seen)) + ". "
        "Выбери ДРУГУЮ область: другой механизм и другая предметная область. "
        "Совпадение по смыслу с любым пунктом списка запрещено."
    )


def _norm(topic: str) -> set[str]:
    """Ключевые слова темы. Короткие аббревиатуры (ef, di, js, ci) сохраняются."""
    words = re.findall(r"[a-zа-я0-9#+]+", (topic or "").lower())
    stop = {
        "и",
        "в",
        "на",
        "с",
        "по",
        "для",
        "как",
        "the",
        "and",
        "of",
        "a",
        "to",
        "через",
    }
    return {w for w in words if len(w) >= 2 and w not in stop}


def topic_repeats(topic: str, covered: list[str]) -> bool:
    """Повтор по смыслу: вхождение одной зоны в другую либо общие ключевые слова.
    Порог — половина ключевых слов меньшей темы (округление вверх).
    Дополнительно: нечёткое совпадение формулировки тем (SequenceMatcher)."""
    from difflib import SequenceMatcher

    a = _norm(topic)
    if not a:
        return False
    ta = re.sub(r"\s+", " ", (topic or "").lower()).strip()
    for c in covered or []:
        b = _norm(c)
        tc = re.sub(r"\s+", " ", (c or "").lower()).strip()
        if not b:
            continue
        if a <= b or b <= a:
            return True
        need = 2 if min(len(a), len(b)) >= 3 else min(len(a), len(b))
        if len(a & b) >= need:
            return True
        if ta and tc and SequenceMatcher(None, ta, tc).ratio() >= 0.75:
            return True
    return False


_CODE_STOP = {
    "import",
    "from",
    "return",
    "print",
    "lambda",
    "none",
    "true",
    "false",
    "def",
    "class",
    "self",
    "this",
    "else",
    "elif",
    "while",
    "for",
    "try",
    "except",
    "finally",
    "with",
    "raise",
    "assert",
    "pass",
    "break",
    "continue",
    "const",
    "let",
    "var",
    "function",
    "async",
    "await",
    "select",
    "where",
    "group",
    "order",
    "limit",
    "join",
    "using",
    "values",
    "index",
    "string",
    "int",
    "float",
    "list",
    "dict",
    "bool",
    "object",
    "varchar",
    "public",
    "private",
    "static",
    "void",
    "new",
}


def _code_fingerprint(code: str) -> set[str]:
    """Нормализованный набор идентификаторов/API-вызовов кода без имён переменных."""
    text = re.sub(r"#[^\n]*|//[^\n]*|--[^\n]*", " ", code or "")
    words = set(re.findall(r"[A-Za-z_][A-Za-z0-9_]*", text))
    return {w.lower() for w in words if len(w) >= 4 and w.lower() not in _CODE_STOP}


def code_repeats(code: str, past_codes: list[str]) -> bool:
    """Повтор кода: пересечение ключевых API-вызовов с любым прошлым сниппетом.

    Порог поднят (inter ≥ 8 и ≥ 0.8): разные сниппеты одного стека естественно
    делят общие API-токены (remember/Button/Text...), а настоящие клоны дают
    ≥ 0.9 — старый порог 5/0.6 брактовал легитимные вопросы.
    """
    a = _code_fingerprint(code)
    if len(a) < 5:
        return False
    for p in past_codes or []:
        b = _code_fingerprint(p)
        if len(b) < 5:
            continue
        inter = len(a & b)
        smaller = min(len(a), len(b))
        if inter >= 8 and inter / smaller >= 0.8:
            return True
    return False


_QUESTION_STOP = {
    "этого",
    "этой",
    "этом",
    "который",
    "которая",
    "которое",
    "которые",
    "чтобы",
    "после",
    "перед",
    "между",
    "также",
    "только",
    "всегда",
    "может",
    "нужно",
    "должен",
    "должна",
    "должно",
    "какой",
    "какая",
    "какие",
    "почему",
    "зачем",
    "опишите",
    "объясните",
    "напишите",
    "найдите",
    "укажите",
    "предложите",
    "определите",
    "диагностируйте",
    "оцените",
    "приведите",
    "расскажите",
    "задание",
    "вопрос",
    "ответ",
    "ответа",
    "ситуацию",
    "ситуация",
    "приведенном",
    "приведённом",
    "приведенного",
    "приведённого",
    "следующем",
    "следующего",
    "кандидат",
    "кандидату",
    "разработчик",
    "разработчика",
    "ассистент",
    "ассистента",
    "инцидент",
    "сервис",
    "сервиса",
    "система",
    "системы",
    "проблема",
    "проблемы",
    "причина",
    "причину",
    "причины",
    "решение",
    "решения",
    "код",
    "кода",
    "коде",
    "логи",
    "логов",
    "совет",
    "совета",
    "прод",
    "production",
    "please",
    "which",
    "what",
    "your",
    "with",
    "that",
    "this",
    "from",
    "they",
    "have",
    "will",
    "would",
    "could",
    "should",
    "about",
}


def _question_terms(text: str) -> set[str]:
    t = re.sub(r"```[\s\S]*?```", " ", (text or "").lower())
    t = t.split("\n\nкод:")[0]
    words = re.findall(r"[a-zа-я0-9#+]{4,}", t)
    return {w for w in words if w not in _QUESTION_STOP}


def question_repeats(question: str, past_questions: list[str]) -> bool:
    """Семантический/формулировочный повтор вопроса относительно прошлых.

    Пороги подняты (0.85 / inter ≥ 8 и ≥ 0.65): вопросы одной стадии в узком
    стеке естественно делят лексику, брактовать нужно почти дословные клоны.
    """
    from difflib import SequenceMatcher

    q = re.sub(r"\s+", " ", (question or "").lower()).strip()
    if len(q) < 30:
        return False
    qa = _question_terms(q)
    for p in past_questions or []:
        pn = re.sub(r"\s+", " ", (p or "").lower()).strip()
        if len(pn) < 30:
            continue
        if SequenceMatcher(None, q, pn).ratio() >= 0.85:
            return True
        pb = _question_terms(pn)
        if qa and pb:
            inter = len(qa & pb)
            smaller = min(len(qa), len(pb))
            if inter >= 8 and inter / smaller >= 0.65:
                return True
    return False


_LEAK = re.compile(
    r'["\']?\s*(topic|reference_answer|chosen_domain|code|rubric|total_score|feedback)'
    r'\s*["\']?\s*[:=]',
    re.I,
)


def sanitize_question(text: str) -> str:
    t = (text or "").replace("\\n", "\n").strip()
    m = _LEAK.search(t)
    if m and (
        m.start() > 20
        or m.group(1).lower()
        in ("reference_answer", "chosen_domain", "total_score", "rubric")
    ):
        t = t[: m.start()]
    t = re.sub(r'^\s*\{\s*["\']?question["\']?\s*:\s*["\']?', "", t)
    # Markdown-заголовки модели («###», «## …») — служебный мусор в задании
    t = re.sub(r"^\s{0,3}#{1,6}\s*", "", t, flags=re.MULTILINE)
    return t.strip().rstrip(",;").strip().strip("\"'{}").strip()
