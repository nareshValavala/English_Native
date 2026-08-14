from datetime import datetime

from pydantic import BaseModel, ConfigDict


class RecordingCreateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    status: str


class RecordingListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    prompt_text: str | None = None
    overall_score: float | None = None
    status: str


class IssueRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    recording_id: int
    word: str | None = None
    category: str
    problem: str
    severity_score: float
    american_version: str | None = None
    practice_words: list[str] = []
    practice_sentence: str | None = None
    recommendation: str | None = None
    word_start: float | None = None
    word_end: float | None = None


class RecordingDetail(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    prompt_text: str | None = None
    audio_path: str
    duration_seconds: float | None = None
    transcript: str | None = None
    overall_score: float | None = None
    status: str
    error_message: str | None = None
    issues: list[IssueRead] = []
