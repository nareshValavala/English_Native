from pydantic import BaseModel, ConfigDict


class WeeklyProgressPoint(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    week_label: str
    avg_score: float
    recording_count: int


class ProgressSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    most_improved: dict | None = None
    needs_work: dict | None = None


class PracticeWordEntry(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    word: str
    category: str
    category_display_name: str
    times_flagged: int
    avg_severity_score: float


class AccentProfile(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    available: bool
    recordings_count: int
    needed: int = 20
    strengths: list[str] = []
    weaknesses: list[str] = []
    # Your own recurring problem words, aggregated across every completed
    # recording (not just the last few) - a personalized practice bank
    # rather than the generic per-category word lists used elsewhere.
    practice_words: list[PracticeWordEntry] = []
