from datetime import datetime

from pydantic import BaseModel, ConfigDict


class LessonProgressEntry(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    category: str
    display_name: str
    attempts_count: int = 0
    consecutive_pass_count: int = 0
    mastered: bool = False
    mastered_at: datetime | None = None
    last_attempt_score: float | None = None
