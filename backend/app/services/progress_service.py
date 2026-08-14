from collections import defaultdict

from sqlalchemy.orm import Session

from app.models import PronunciationIssue, Recording
from app.schemas.progress import ProgressSummary, WeeklyProgressPoint
from app.services import scoring


def weekly_progress(db: Session) -> list[WeeklyProgressPoint]:
    completed = (
        db.query(Recording)
        .filter(Recording.status == "completed")
        .order_by(Recording.created_at.asc())
        .all()
    )

    buckets: dict[tuple[int, int], list[Recording]] = defaultdict(list)
    for recording in completed:
        year, week, _weekday = recording.created_at.isocalendar()
        buckets[(year, week)].append(recording)

    points: list[WeeklyProgressPoint] = []
    for (year, week) in sorted(buckets.keys()):
        recs = buckets[(year, week)]
        scores = [r.overall_score for r in recs if r.overall_score is not None]
        avg_score = sum(scores) / len(scores) if scores else 0.0
        points.append(
            WeeklyProgressPoint(
                week_label=f"{year}-W{week:02d}",
                avg_score=avg_score,
                recording_count=len(recs),
            )
        )
    return points


def _week_key(recording: Recording) -> tuple[int, int]:
    year, week, _weekday = recording.created_at.isocalendar()
    return (year, week)


def _category_avgs_for_recordings(db: Session, recording_ids: list[int]) -> dict[str, float]:
    if not recording_ids:
        return {}
    issues = (
        db.query(PronunciationIssue)
        .filter(PronunciationIssue.recording_id.in_(recording_ids))
        .all()
    )
    totals: dict[str, list[float]] = defaultdict(list)
    for issue in issues:
        totals[issue.category].append(issue.severity_score)
    return {category: sum(vals) / len(vals) for category, vals in totals.items()}


def progress_summary(db: Session) -> ProgressSummary:
    completed = (
        db.query(Recording)
        .filter(Recording.status == "completed")
        .order_by(Recording.created_at.desc())
        .all()
    )

    weeks: dict[tuple[int, int], list[Recording]] = defaultdict(list)
    for recording in completed:
        weeks[_week_key(recording)].append(recording)

    distinct_weeks_sorted = sorted(weeks.keys(), reverse=True)
    if len(distinct_weeks_sorted) < 2:
        return ProgressSummary(most_improved=None, needs_work=None)

    recent_week_key = distinct_weeks_sorted[0]
    prior_week_key = distinct_weeks_sorted[1]

    recent_ids = [r.id for r in weeks[recent_week_key]]
    prior_ids = [r.id for r in weeks[prior_week_key]]

    recent_avgs = _category_avgs_for_recordings(db, recent_ids)
    prior_avgs = _category_avgs_for_recordings(db, prior_ids)

    most_improved = None
    best_delta = None
    for category, recent_score in recent_avgs.items():
        if category in prior_avgs:
            delta = recent_score - prior_avgs[category]
            if best_delta is None or delta > best_delta:
                best_delta = delta
                most_improved = category

    most_improved_result = None
    if most_improved is not None and best_delta is not None:
        most_improved_result = {
            "category": most_improved,
            "display_name": scoring.category_display_name(most_improved),
            "delta": best_delta,
        }

    needs_work_result = None
    if recent_avgs:
        needs_work_category = min(recent_avgs, key=lambda c: recent_avgs[c])
        needs_work_result = {
            "category": needs_work_category,
            "display_name": scoring.category_display_name(needs_work_category),
            "avg_score": recent_avgs[needs_work_category],
        }

    return ProgressSummary(most_improved=most_improved_result, needs_work=needs_work_result)
