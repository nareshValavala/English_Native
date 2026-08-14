from datetime import datetime

from sqlalchemy import DateTime, Float, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class LessonMastery(Base):
    """Tracks pass/fail progress per tracked category, from Lessons-flow
    drill attempts only (recordings with `Recording.lesson_category` set).
    One row per category, created lazily on first attempt."""

    __tablename__ = "lesson_mastery"

    category: Mapped[str] = mapped_column(String, primary_key=True)
    attempts_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    consecutive_pass_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    mastered_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    last_attempt_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False
    )
