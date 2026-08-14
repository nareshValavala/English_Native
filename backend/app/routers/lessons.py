from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import LessonMastery
from app.schemas.lessons import LessonProgressEntry
from app.services import scoring
from app.services.categories import CATEGORIES
from app.services.lessons import MASTERY_STREAK

router = APIRouter(prefix="/lessons", tags=["lessons"])


@router.get("/personalized-order")
async def personalized_order(db: Session = Depends(get_db)):
    return {"order": scoring.personalized_category_order(db)}


@router.get("/progress", response_model=list[LessonProgressEntry])
async def lesson_progress(db: Session = Depends(get_db)):
    """All 17 tracked categories with mastery state — categories with no
    LessonMastery row yet (never attempted through the Lessons flow) come
    back as untouched zero/False defaults, not missing."""
    existing = {m.category: m for m in db.query(LessonMastery).all()}

    entries = []
    for code, display_name in CATEGORIES.items():
        mastery = existing.get(code)
        if mastery is None:
            entries.append(LessonProgressEntry(category=code, display_name=display_name))
        else:
            entries.append(
                LessonProgressEntry(
                    category=code,
                    display_name=display_name,
                    attempts_count=mastery.attempts_count,
                    consecutive_pass_count=mastery.consecutive_pass_count,
                    mastered=mastery.mastered_at is not None,
                    mastered_at=mastery.mastered_at,
                    last_attempt_score=mastery.last_attempt_score,
                )
            )
    return entries


@router.get("/mastery-streak")
async def mastery_streak():
    return {"streak_required": MASTERY_STREAK}
