from fastapi import APIRouter, Depends, HTTPException, Query, Request

try:
    from ..auth import UserDB, get_current_user
except ImportError:  # pragma: no cover
    from app.auth import UserDB, get_current_user

from ..feed_service import get_stack_feed
from ..guides_catalog import get_guides
from .auth import limiter

router = APIRouter(prefix="/api/feed", tags=["feed"])


@router.get("/stack")
@limiter.limit("30/minute")
async def stack_feed(
    request: Request,
    stack: str | None = Query(None),
    limit: int = Query(5, ge=1, le=10),
):
    """Реальные публикации по стеку. Кэш 72ч, ИИ только ранжирует и пересказывает."""
    return await get_stack_feed(stack, limit)


@router.get("/guides")
async def skill_guides(user: UserDB = Depends(get_current_user)):
    """Материалы под оси ниже 75. Пересборка при смене баллов/пробелов."""
    return await get_guides(user)


@router.post("/refresh")
async def refresh(
    stack: str | None = Query(None), user: UserDB = Depends(get_current_user)
):
    if getattr(user, "role", None) != "admin":
        raise HTTPException(403, "Только для модератора")
    feed = await get_stack_feed(stack, 5, force=True)
    guides = await get_guides(user, force=True)
    return {"feed": feed, "guides": guides}
