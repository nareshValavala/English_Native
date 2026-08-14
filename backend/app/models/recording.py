from datetime import datetime

from sqlalchemy import DateTime, Float, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Recording(Base):
    __tablename__ = "recordings"

    id: Mapped[int] = mapped_column(primary_key=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, nullable=False, index=True
    )
    prompt_text: Mapped[str | None] = mapped_column(String, nullable=True)
    audio_path: Mapped[str] = mapped_column(String, nullable=False)
    duration_seconds: Mapped[float | None] = mapped_column(Float, nullable=True)
    transcript: Mapped[str | None] = mapped_column(Text, nullable=True)
    overall_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    status: Mapped[str] = mapped_column(String, nullable=False, default="pending")
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Set only when this recording was submitted through the Lessons drill
    # flow (not the freeform Record/Practice pages) - identifies which
    # category code to evaluate pass/fail against for LessonMastery. Null
    # for ordinary recordings.
    lesson_category: Mapped[str | None] = mapped_column(String, nullable=True)

    issues: Mapped[list["PronunciationIssue"]] = relationship(
        "PronunciationIssue",
        back_populates="recording",
        cascade="all, delete-orphan",
    )
