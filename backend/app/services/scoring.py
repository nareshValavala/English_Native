from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models import PronunciationIssue, Recording
from app.services import categories


def lowest_scoring_categories(db: Session, limit: int = 3) -> list[tuple[str, float]]:
    """Average severity_score per category across the last 3 completed recordings.

    Returns the worst `limit` categories sorted ascending by avg score (lowest first).
    """
    recent_recording_ids = [
        r.id
        for r in (
            db.query(Recording.id)
            .filter(Recording.status == "completed")
            .order_by(Recording.created_at.desc())
            .limit(3)
            .all()
        )
    ]
    if not recent_recording_ids:
        return []

    rows = (
        db.query(
            PronunciationIssue.category,
            func.avg(PronunciationIssue.severity_score).label("avg_score"),
        )
        .filter(PronunciationIssue.recording_id.in_(recent_recording_ids))
        .group_by(PronunciationIssue.category)
        .order_by(func.avg(PronunciationIssue.severity_score).asc())
        .limit(limit)
        .all()
    )
    return [(category, float(avg_score)) for category, avg_score in rows]


def category_display_name(code: str) -> str:
    return categories.CATEGORIES.get(code, code)


def personalized_category_order(db: Session) -> list[str]:
    """All 17 category codes ranked worst-to-best by average severity_score
    across every completed recording (not just the last 3, unlike
    `lowest_scoring_categories` - lesson ordering should reflect your whole
    history, not just recent takes). Categories never flagged in any
    recording have no signal to rank by, so they're appended at the end in
    the fixed taxonomy order as a sensible fallback - would rather teach a
    known weakness first than guess at one with zero evidence."""
    rows = (
        db.query(
            PronunciationIssue.category,
            func.avg(PronunciationIssue.severity_score).label("avg_score"),
        )
        .join(Recording, Recording.id == PronunciationIssue.recording_id)
        .filter(Recording.status == "completed")
        .group_by(PronunciationIssue.category)
        .order_by(func.avg(PronunciationIssue.severity_score).asc())
        .all()
    )
    ranked = [category for category, _avg in rows if category in categories.CATEGORIES]
    remaining = [c for c in categories.CATEGORIES if c not in ranked]
    return ranked + remaining
