from sqlalchemy import JSON, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base


class User(Base):
    __tablename__ = "users"
    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    email: Mapped[str | None] = mapped_column(String(254), unique=True)
    name: Mapped[str] = mapped_column(String(64))
    password_hash: Mapped[str | None] = mapped_column(String(256))
    demo: Mapped[bool] = mapped_column(default=False)
    xp: Mapped[int] = mapped_column(default=0)


class LoginSession(Base):
    __tablename__ = "login_sessions"
    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    expires: Mapped[int] = mapped_column(index=True)
    created: Mapped[int] = mapped_column(default=0)


class Module(Base):
    __tablename__ = "modules"
    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    data: Mapped[dict] = mapped_column(JSON)


class Lesson(Base):
    __tablename__ = "lessons"
    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    module_id: Mapped[str] = mapped_column(ForeignKey("modules.id"), index=True)
    data: Mapped[dict] = mapped_column(JSON)


class Mission(Base):
    __tablename__ = "missions"
    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    module_id: Mapped[str] = mapped_column(ForeignKey("modules.id"), index=True)
    data: Mapped[dict] = mapped_column(JSON)


class Question(Base):
    __tablename__ = "questions"
    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    module_id: Mapped[str] = mapped_column(ForeignKey("modules.id"), index=True)
    data: Mapped[dict] = mapped_column(JSON)


class Achievement(Base):
    __tablename__ = "achievements"
    id: Mapped[str] = mapped_column(String(48), primary_key=True)
    data: Mapped[dict] = mapped_column(JSON)


class Attempt(Base):
    __tablename__ = "attempts"
    __table_args__ = (UniqueConstraint("user_id", "request_id"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    request_id: Mapped[str] = mapped_column(String(36))
    item_id: Mapped[str] = mapped_column(String(48))
    result: Mapped[dict] = mapped_column(JSON)
    created: Mapped[str] = mapped_column(String(40))


class UserProgress(Base):
    __tablename__ = "user_progress"
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    item_id: Mapped[str] = mapped_column(String(48), primary_key=True)


class UserAchievement(Base):
    __tablename__ = "user_achievements"
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    achievement_id: Mapped[str] = mapped_column(ForeignKey("achievements.id"), primary_key=True)
