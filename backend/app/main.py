from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from starlette.middleware.sessions import SessionMiddleware

from .auth import init_db as init_auth_db
from .config import settings
from .interview_store import init_db as init_interview_db
from .routers import (
    admin,
    auth,
    auth_github,
    billing,
    catalog,
    chat,
    company,
    feed,
    github,
    interview,
    media,
    vacancy,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_auth_db()
    await init_interview_db()
    yield


app = FastAPI(title="Verum API", version="0.1.0", lifespan=lifespan)
from starlette.middleware.base import BaseHTTPMiddleware


class _SecurityHeaders(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        r = await call_next(request)
        r.headers.setdefault("X-Content-Type-Options", "nosniff")
        r.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
        r.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        r.headers.setdefault(
            "Strict-Transport-Security", "max-age=31536000; includeSubDomains"
        )
        return r


app.add_middleware(_SecurityHeaders)

from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from .routers.auth import limiter as _limiter

app.state.limiter = _limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(
    SessionMiddleware,
    secret_key=settings.SECRET_KEY,
    same_site="lax",
    https_only=settings.SECURE_COOKIES,
)

app.include_router(media.router)
app.include_router(catalog.router)
app.include_router(interview.router)
app.include_router(auth.router)
app.include_router(github.router)
app.include_router(auth_github.router)
app.include_router(chat.router)
app.include_router(company.router)
app.include_router(admin.router)
app.include_router(billing.router)
app.include_router(feed.router)
app.include_router(vacancy.router)


import os

os.makedirs("uploads", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")


@app.get("/api/health")
def health():
    return {"ok": True}


from fastapi import Request, Response
from fastapi.responses import JSONResponse
from starlette.status import HTTP_500_INTERNAL_SERVER_ERROR


@app.exception_handler(Exception)
async def handle_general_exception(request: Request, exc: Exception):
    # Логируем ошибку для отладки
    import traceback

    traceback.print_exc()
    # Возвращаем ответ с заголовком CORS, чтобы браузер не блокировал его
    return JSONResponse(
        status_code=HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "Internal Server Error"},
    )
