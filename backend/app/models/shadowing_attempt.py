from datetime import datetime

from sqlalchemy import DateTime, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class ShadowingAttempt(Base):
    """One shadowing session: a passage, Piper's reference prosody profile
    for it, and the user's own recorded attempt (video+audio, for their own
    playback review) plus its analyzed prosody profile once processed.

    `reference_profile`/`user_profile` store `prosody.extract_profile()`'s
    dict as JSON text - same pattern as `PronunciationIssue.practice_words`
    (a JSON blob column, not a fully normalized relation, since this data is
    only ever read back as a whole for charting, never queried by field)."""

    __tablename__ = "shadowing_attempts"

    id: Mapped[int] = mapped_column(primary_key=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, nullable=False, index=True
    )
    passage_text: Mapped[str] = mapped_column(Text, nullable=False)
    video_path: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[str] = mapped_column(String, nullable=False, default="pending")
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    reference_profile: Mapped[str] = mapped_column(Text, nullable=False)
    user_profile: Mapped[str | None] = mapped_column(Text, nullable=True)
