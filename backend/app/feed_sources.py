"""Реальные RSS/Atom официальных источников. URL не генерируются моделью."""

STACK_FEEDS: dict[str, list[str]] = {
    "backend": [
        "https://www.postgresql.org/news.rss",
        "https://go.dev/blog/feed.atom",
        "https://nodejs.org/en/feed/blog.xml",
        "https://www.djangoproject.com/rss/weblog/",
        "https://spring.io/blog.atom",
        "https://devblogs.microsoft.com/dotnet/feed/",
    ],
    "frontend": [
        "https://react.dev/rss.xml",
        "https://web.dev/static/blog/feed.xml",
        "https://developer.mozilla.org/en-US/blog/rss.xml",
        "https://blog.chromium.org/feeds/posts/default",
        "https://vitejs.dev/blog.rss.xml",
    ],
    "fullstack": [
        "https://react.dev/rss.xml",
        "https://nodejs.org/en/feed/blog.xml",
        "https://www.postgresql.org/news.rss",
        "https://web.dev/static/blog/feed.xml",
    ],
    "mobile": [
        "https://www.swift.org/atom.xml",
        "https://android-developers.googleblog.com/feeds/posts/default",
        "https://reactnative.dev/blog/rss.xml",
    ],
    "devops": [
        "https://kubernetes.io/feed.xml",
        "https://www.docker.com/blog/feed/",
        "https://opentelemetry.io/blog/index.xml",
        "https://fluxcd.io/blog/index.xml",
    ],
    "data / ml": [
        "https://huggingface.co/blog/feed.xml",
        "https://clickhouse.com/blog/rss.xml",
        "https://pytorch.org/blog/feed.xml",
    ],
    "gamedev": [
        "https://blog.unity.com/feed",
        "https://www.unrealengine.com/en-US/rss",
    ],
}

GENERAL_FEEDS = [
    "https://github.blog/feed/",
    "https://stackoverflow.blog/feed/",
]

ALIASES = {
    "mobile (ios)": "mobile", "mobile (android)": "mobile",
    "devops / sre": "devops", "data analyst": "data / ml", "analytics": "data / ml",
}


def norm_stack(stack: str | None) -> str:
    s = (stack or "").strip().lower()
    return ALIASES.get(s, s)


def feeds_for(stack: str | None) -> list[str]:
    key = norm_stack(stack)
    return list(dict.fromkeys(STACK_FEEDS.get(key, []) + GENERAL_FEEDS))
