"""Background pipeline: transcribe -> recognize phonemes -> score -> persist.

Same `status` state machine as before the local-analysis rework
(`pending -> transcribing -> analyzing -> completed|failed`), same
persistence loop. Only the `analyzing` step's internals changed: instead of
calling a cloud multimodal LLM (`app.services.llm`, deleted), it runs a fully
local phoneme-level GOP scoring pass (`app.services.phoneme`) plus an
acoustic prosody pass (`app.services.prosody`), then fills in coaching text
(`app.services.coaching_text`). `AnalysisResult` is now constructed directly
from locally-computed values, so it's correct by construction - no more
"validate untrusted LLM JSON, retry on schema mismatch" step.
"""
import asyncio
import json

from app.database import SessionLocal
from app.models import PronunciationIssue, Recording
from app.schemas.analysis import AnalysisResult
from app.services import categories, coaching_text, lessons, prosody
from app.services.phoneme import g2p, gop, recognizer
from app.services.transcription import transcribe


def _build_recommendation(issue) -> str:
    american_version = issue.american_version
    practice_words = issue.practice_words or []
    if american_version and practice_words:
        return (
            f"Say '{issue.word}' as '{american_version}'. "
            f"Practice: {', '.join(practice_words)}."
        )
    if american_version:
        return f"Say '{issue.word}' as '{american_version}'."
    if practice_words:
        return f"Practice: {', '.join(practice_words)}."
    return issue.problem


def _summarize(raw_issues: list[dict]) -> tuple[float, list[str], list[str]]:
    """Overall score + strengths + next-training-focus, derived from
    per-issue severity scores averaged per category."""
    if not raw_issues:
        return 70.0, [], []

    overall_score = sum(i["severity_score"] for i in raw_issues) / len(raw_issues)

    by_category: dict[str, list[float]] = {}
    for issue in raw_issues:
        by_category.setdefault(issue["category"], []).append(issue["severity_score"])
    averages = {cat: sum(scores) / len(scores) for cat, scores in by_category.items()}

    strengths = [
        categories.CATEGORIES[cat]
        for cat, avg in sorted(averages.items(), key=lambda kv: kv[1], reverse=True)
        if avg >= 80 and cat in categories.CATEGORIES
    ]
    worst = sorted(averages.items(), key=lambda kv: kv[1])[:3]
    next_training_focus = [
        categories.CATEGORIES[cat] for cat, _avg in worst if cat in categories.CATEGORIES
    ]

    return overall_score, strengths, next_training_focus


async def run_pipeline(recording_id: int) -> None:
    db = SessionLocal()
    try:
        recording = db.get(Recording, recording_id)
        if recording is None:
            return

        try:
            # Step 1: transcription (unchanged - still needed for word timestamps)
            recording.status = "transcribing"
            db.commit()

            transcription_result = await asyncio.to_thread(transcribe, recording.audio_path)
            recording.transcript = transcription_result["text"]
            db.commit()

            # Step 2: local phoneme + prosody analysis
            recording.status = "analyzing"
            db.commit()

            word_issues: list[dict] = []
            prompt_text = recording.prompt_text or recording.transcript
            if prompt_text and prompt_text.strip():
                # Word-level GOP scoring needs a known expected sentence to derive
                # expected phonemes from; without one (no prompt and no transcript)
                # we skip it and rely on prosody-only analysis below.
                recognized = await asyncio.to_thread(recognizer.recognize, recording.audio_path)
                expected = g2p.expected_phonemes(prompt_text)
                word_issues = gop.score_words(expected, recognized, transcription_result["words"])

            prosody_issues = await asyncio.to_thread(
                prosody.analyze, recording.audio_path, transcription_result["words"]
            )

            raw_issues = word_issues + prosody_issues
            raw_issues = coaching_text.enrich(raw_issues)

            overall_score, strengths, next_training_focus = _summarize(raw_issues)

            result = AnalysisResult.model_validate(
                {
                    "overall_score": overall_score,
                    "issues": raw_issues,
                    "strengths": strengths,
                    "next_training_focus": next_training_focus,
                }
            )

            # Step 3: persist results
            recording.overall_score = result.overall_score

            for issue in result.issues:
                db.add(
                    PronunciationIssue(
                        recording_id=recording.id,
                        word=issue.word,
                        category=issue.category,
                        problem=issue.problem,
                        severity_score=issue.severity_score,
                        american_version=issue.american_version,
                        practice_words=json.dumps(issue.practice_words),
                        practice_sentence=issue.practice_sentence,
                        recommendation=_build_recommendation(issue),
                        word_start=issue.word_start,
                        word_end=issue.word_end,
                    )
                )

            if recording.lesson_category:
                lessons.record_attempt(db, recording.lesson_category, result.issues)

            recording.status = "completed"
            db.commit()
        except Exception as exc:  # noqa: BLE001 - pipeline must never leave a stuck row
            db.rollback()
            recording.status = "failed"
            recording.error_message = str(exc)
            db.commit()
    finally:
        db.close()
