from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.services.categories import CATEGORIES


class AnalysisIssue(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    word: str | None = None
    category: str
    problem: str
    severity_score: float = Field(ge=0, le=100)
    american_version: str | None = None
    practice_words: list[str] = Field(default_factory=list)
    practice_sentence: str | None = None
    word_start: float | None = None
    word_end: float | None = None

    @field_validator("category")
    @classmethod
    def category_must_be_known(cls, v: str) -> str:
        if v not in CATEGORIES:
            raise ValueError(
                f"category {v!r} is not one of the allowed categories: "
                f"{sorted(CATEGORIES.keys())}"
            )
        return v


class AnalysisResult(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    overall_score: float = Field(ge=0, le=100)
    issues: list[AnalysisIssue] = Field(default_factory=list)
    strengths: list[str] = Field(default_factory=list)
    next_training_focus: list[str] = Field(default_factory=list)
