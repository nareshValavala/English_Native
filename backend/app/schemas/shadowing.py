from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict


class ReferenceProfileResponse(BaseModel):
    profile: dict[str, Any]
    words: list[dict[str, Any]]


class ShadowingAttemptCreateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    status: str


class ShadowingAttemptDetail(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    passage_text: str
    status: str
    error_message: str | None = None
    reference_profile: dict[str, Any]
    user_profile: dict[str, Any] | None = None
