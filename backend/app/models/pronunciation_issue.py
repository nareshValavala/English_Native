from sqlalchemy import Float, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class PronunciationIssue(Base):
    __tablename__ = "pronunciation_issues"

    id: Mapped[int] = mapped_column(primary_key=True)
    recording_id: Mapped[int] = mapped_column(
        ForeignKey("recordings.id", ondelete="CASCADE"), nullable=False, index=True
    )
    word: Mapped[str | None] = mapped_column(String, nullable=True)
    category: Mapped[str] = mapped_column(String, nullable=False, index=True)
    problem: Mapped[str] = mapped_column(Text, nullable=False)
    severity_score: Mapped[float] = mapped_column(Float, nullable=False)
    american_version: Mapped[str | None] = mapped_column(String, nullable=True)
    practice_words: Mapped[str | None] = mapped_column(Text, nullable=True)
    practice_sentence: Mapped[str | None] = mapped_column(Text, nullable=True)
    recommendation: Mapped[str | None] = mapped_column(Text, nullable=True)
    # This word's timing within the original recording's own audio (from
    # whisper's word-level timestamps), not the correct/reference
    # pronunciation - lets the frontend clip and play back exactly this word
    # from the user's own recording, for a "hear mine vs. hear it correctly"
    # comparison. Null for recording-level issues (word is also None then).
    word_start: Mapped[float | None] = mapped_column(Float, nullable=True)
    word_end: Mapped[float | None] = mapped_column(Float, nullable=True)

    recording: Mapped["Recording"] = relationship(
        "Recording", back_populates="issues"
    )
