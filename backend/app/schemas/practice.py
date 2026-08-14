from datetime import datetime

from pydantic import BaseModel, ConfigDict


class TodaysPracticePlan(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    focus_categories: list[str] = []
    warmup_words: list[str] = []
    practice_sentence: str
    based_on_recordings: int


class PracticeHistoryCreate(BaseModel):
    category: str | None = None
    exercise: str
    score_before: float | None = None
    score_after: float | None = None
    recording_id: int | None = None


class PracticeHistoryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    date: datetime
    category: str | None = None
    exercise: str
    score_before: float | None = None
    score_after: float | None = None
    recording_id: int | None = None
