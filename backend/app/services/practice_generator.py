import json

from sqlalchemy.orm import Session

from app.models import PronunciationIssue, Recording
from app.schemas.practice import TodaysPracticePlan
from app.services import scoring

_DEFAULT_SENTENCE = "The weather was wonderful when we went to work on Wednesday."


def build_todays_practice(db: Session) -> TodaysPracticePlan:
    worst_categories = scoring.lowest_scoring_categories(db, limit=3)

    if not worst_categories:
        return TodaysPracticePlan(
            focus_categories=[],
            warmup_words=[],
            practice_sentence="Record a baseline sample to unlock a personalized practice plan.",
            based_on_recordings=0,
        )

    based_on_recordings = min(
        3,
        db.query(Recording).filter(Recording.status == "completed").count(),
    )

    warmup_words: list[str] = []
    practice_sentence: str | None = None
    focus_categories: list[str] = []

    for category, _avg_score in worst_categories:
        focus_categories.append(scoring.category_display_name(category))

        recent_issues = (
            db.query(PronunciationIssue)
            .join(Recording, PronunciationIssue.recording_id == Recording.id)
            .filter(PronunciationIssue.category == category)
            .order_by(Recording.created_at.desc())
            .limit(5)
            .all()
        )

        for issue in recent_issues:
            if issue.practice_words:
                try:
                    words = json.loads(issue.practice_words)
                except (json.JSONDecodeError, TypeError):
                    words = []
                for w in words:
                    if w not in warmup_words:
                        warmup_words.append(w)

            if practice_sentence is None and issue.practice_sentence:
                practice_sentence = issue.practice_sentence

        if len(warmup_words) >= 6:
            break

    warmup_words = warmup_words[:6]

    return TodaysPracticePlan(
        focus_categories=focus_categories,
        warmup_words=warmup_words,
        practice_sentence=practice_sentence or _DEFAULT_SENTENCE,
        based_on_recordings=based_on_recordings,
    )
