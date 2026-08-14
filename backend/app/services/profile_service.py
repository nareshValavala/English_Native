from collections import defaultdict

from sqlalchemy.orm import Session

from app.models import PronunciationIssue, Recording
from app.schemas.progress import AccentProfile, PracticeWordEntry
from app.services import scoring

_NEEDED_RECORDINGS = 20
_STRENGTH_THRESHOLD = 75
_WEAKNESS_THRESHOLD = 60
_MAX_PRACTICE_WORDS = 20


def _practice_words(issues: list[PronunciationIssue]) -> list[PracticeWordEntry]:
    """Your own recurring problem words, aggregated across every completed
    recording - a personalized bank rather than the generic per-category
    word lists used elsewhere (RecordPage practice text, daily practice).
    Grouped by (lowercased word, category) so the same word flagged under
    different categories on different takes is tracked separately."""
    grouped: dict[tuple[str, str], list[float]] = defaultdict(list)
    display_word: dict[tuple[str, str], str] = {}

    for issue in issues:
        if not issue.word:
            continue  # recording-level prosody issues aren't word-specific
        key = (issue.word.lower(), issue.category)
        grouped[key].append(issue.severity_score)
        display_word.setdefault(key, issue.word)

    entries = [
        PracticeWordEntry(
            word=display_word[key],
            category=key[1],
            category_display_name=scoring.category_display_name(key[1]),
            times_flagged=len(scores),
            avg_severity_score=sum(scores) / len(scores),
        )
        for key, scores in grouped.items()
    ]

    # Recurring problems first (a one-off slip is less actionable than
    # something that keeps showing up), then worst-scoring among ties.
    entries.sort(key=lambda e: (-e.times_flagged, e.avg_severity_score))
    return entries[:_MAX_PRACTICE_WORDS]


def get_accent_profile(db: Session) -> AccentProfile:
    completed_count = db.query(Recording).filter(Recording.status == "completed").count()

    if completed_count < _NEEDED_RECORDINGS:
        return AccentProfile(
            available=False,
            recordings_count=completed_count,
            needed=_NEEDED_RECORDINGS,
        )

    completed_ids = [
        r.id for r in db.query(Recording.id).filter(Recording.status == "completed").all()
    ]
    issues = (
        db.query(PronunciationIssue)
        .filter(PronunciationIssue.recording_id.in_(completed_ids))
        .all()
    )

    totals: dict[str, list[float]] = defaultdict(list)
    for issue in issues:
        totals[issue.category].append(issue.severity_score)

    avgs = {category: sum(vals) / len(vals) for category, vals in totals.items()}

    strengths = sorted(
        (c for c, score in avgs.items() if score >= _STRENGTH_THRESHOLD),
        key=lambda c: avgs[c],
        reverse=True,
    )
    weaknesses = sorted(
        (c for c, score in avgs.items() if score < _WEAKNESS_THRESHOLD),
        key=lambda c: avgs[c],
    )

    return AccentProfile(
        available=True,
        recordings_count=completed_count,
        strengths=[scoring.category_display_name(c) for c in strengths],
        weaknesses=[scoring.category_display_name(c) for c in weaknesses],
        practice_words=_practice_words(issues),
    )
