import pytest
from pydantic import ValidationError

from app.schemas.analysis import AnalysisResult


def _valid_payload() -> dict:
    return {
        "overall_score": 72,
        "issues": [
            {
                "word": "water",
                "category": "t_flap",
                "problem": "T sounds like a hard T instead of a flap.",
                "severity_score": 55,
                "american_version": "wa-der",
                "practice_words": ["water", "better", "butter"],
                "practice_sentence": "Better water tastes better.",
            }
        ],
        "strengths": ["Good pacing"],
        "next_training_focus": ["t_flap"],
    }


def test_valid_analysis_result_parses():
    result = AnalysisResult.model_validate(_valid_payload())
    assert result.overall_score == 72
    assert result.issues[0].category == "t_flap"
    assert result.issues[0].practice_words == ["water", "better", "butter"]


def test_invalid_category_raises():
    payload = _valid_payload()
    payload["issues"][0]["category"] = "not_a_real_category"
    with pytest.raises(ValidationError):
        AnalysisResult.model_validate(payload)


def test_missing_required_field_raises():
    payload = _valid_payload()
    del payload["issues"][0]["severity_score"]
    with pytest.raises(ValidationError):
        AnalysisResult.model_validate(payload)
