import asyncio
import os
import sys

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.auth import SessionLocal, UserDB, get_password_hash, init_db
from sqlalchemy import select


async def create_admin(email, password, name="Главный Админ"):
    await init_db()
    async with SessionLocal() as db:
        result = await db.execute(select(UserDB).where(UserDB.email == email))
        existing = result.scalars().first()

        if existing:
            print(f"⚠️  Пользователь с email {email} уже существует.")
            if existing.role != "admin":
                existing.role = "admin"
                await db.commit()
                print(f"✅ Роль пользователя {email} изменена на ADMIN.")
            else:
                print(f"ℹ️  Пользователь {email} уже является администратором.")
            return

        admin = UserDB(
            email=email,
            hashed_password=get_password_hash(password),
            role="admin",
            full_name=name,
        )
        db.add(admin)
        await db.commit()
        print(f"✅ Администратор {email} успешно создан!")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Использование: python create_admin.py <email> [password]")
        print(
            "Пароль без аргумента запрашивается интерактивно (не виден в ps/истории)."
        )
        sys.exit(1)
    email = sys.argv[1]
    if len(sys.argv) >= 3:
        # Пароль в argv виден в списке процессов — для автоматизации, не для ручного ввода
        password = sys.argv[2]
    else:
        import getpass

        password = getpass.getpass("Пароль: ")
        confirm = getpass.getpass("Пароль ещё раз: ")
        if password != confirm:
            print("Пароли не совпадают.")
            sys.exit(1)
    asyncio.run(create_admin(email, password))
