import os
import uuid
from pathlib import Path

import magic
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy import select

from ..auth import SessionLocal, UserDB, get_current_user
from ..interview_store import get as get_interview

router = APIRouter(prefix="/api/media", tags=["media"])

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

MAX_VIDEO_BYTES = 500 * 1024 * 1024
ALLOWED_VIDEO_EXT = {"webm", "mp4", "ogg"}


def _enforce_file_limit(interview_id: str, max_files: int = 3):
    """Держит не более max_files видео на интервью: самые старые удаляются."""
    import glob

    pattern = str(UPLOAD_DIR / f"{interview_id}_*")
    files = glob.glob(pattern)
    if len(files) < max_files:
        return
    files.sort(key=lambda f: os.path.getmtime(f) if os.path.exists(f) else 0)
    for f in files[: len(files) - max_files + 1]:
        try:
            os.remove(f)
            print(f"  🗑️ media: удалён старый файл {f} (лимит {max_files})")
        except Exception as e:
            print(f"  ⚠️ media: не удалось удалить {f}: {e}")


@router.post("/upload")
async def upload_video(
    interview_id: str,
    file: UploadFile = File(...),
    user: UserDB = Depends(get_current_user),
):
    if not interview_id or not interview_id.strip():
        raise HTTPException(400, "interview_id is required")

    if not file.content_type or not file.content_type.startswith(("video/", "audio/")):
        raise HTTPException(400, "Разрешены только видео или аудио файлы")

    # Проверка реального содержимого (защита от подделки расширений)
    file_head = await file.read(2048)
    await file.seek(0)
    mime = magic.from_buffer(file_head, mime=True)
    if not mime.startswith(("video/", "audio/")):
        raise HTTPException(400, "Файл не является видео/аудио (обнаружена подделка)")

    it = await get_interview(interview_id)
    if not it:
        raise HTTPException(404, "Interview not found")
    if not it.user_id:
        # Legacy-интервью без владельца: чужая загрузка запрещена
        raise HTTPException(400, "Интервью не привязано к пользователю")
    if it.user_id != user.id:
        raise HTTPException(403, "Это интервью принадлежит другому пользователю")

    if it.rejected:
        return {"status": "ignored", "message": "Interview rejected. Video discarded."}

    _safe_name = Path(file.filename).name if file.filename else "video.webm"
    ext = _safe_name.rsplit(".", 1)[-1].lower() if "." in _safe_name else "webm"
    if ext not in ALLOWED_VIDEO_EXT:
        raise HTTPException(400, "Недопустимый формат видео. Разрешены: webm, mp4.")
    filename = f"{interview_id}_{uuid.uuid4().hex[:8]}.{ext}"
    filepath = UPLOAD_DIR / filename

    # Лимит файлов на интервью: старые замещаются, диск не переполняется
    _enforce_file_limit(interview_id, max_files=3)

    total = 0
    try:
        with open(filepath, "wb") as buffer:
            while True:
                chunk = await file.read(1024 * 1024)
                if not chunk:
                    break
                total += len(chunk)
                if total > MAX_VIDEO_BYTES:
                    buffer.close()
                    try:
                        os.remove(filepath)
                    except Exception:
                        pass
                    raise HTTPException(413, "Файл слишком большой (максимум 500 МБ)")
                buffer.write(chunk)
    except HTTPException:
        raise
    except Exception as e:
        try:
            os.remove(filepath)
        except Exception:
            pass
        raise HTTPException(500, f"Ошибка сохранения: {e}")

    # Race condition: интервью могло стать rejected, пока писали
    it_after = await get_interview(interview_id)
    if it_after and it_after.rejected:
        try:
            os.remove(filepath)
        except Exception:
            pass
        return {
            "status": "ignored",
            "message": "Interview became rejected during upload.",
        }

    # ✅ Сразу привязываем файл к пользователю через interview.user_id
    if it_after and it_after.user_id:
        try:
            async with SessionLocal() as db:
                result = await db.execute(
                    select(UserDB).where(UserDB.id == it_after.user_id)
                )
                user = result.scalars().first()
                if user:
                    user.interview_video_url = f"/uploads/{filename}"
                    await db.commit()
                    print(
                        f"  📎 media.upload: привязал видео к user_id={user.id}: {user.interview_video_url}"
                    )
                else:
                    print(f"  ⚠️ media.upload: user_id={it_after.user_id} не найден")
        except Exception as e:
            print(f"  ⚠️ media.upload: не удалось обновить interview_video_url: {e}")

    return {"status": "ok", "filename": filename, "path": str(filepath), "size": total}
