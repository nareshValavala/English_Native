from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import PracticeHistory
from app.schemas.practice import PracticeHistoryCreate, PracticeHistoryRead, TodaysPracticePlan
from app.services.practice_generator import build_todays_practice

router = APIRouter(prefix="/practice", tags=["practice"])


@router.get("/today", response_model=TodaysPracticePlan)
async def get_todays_practice(db: Session = Depends(get_db)):
    return build_todays_practice(db)


@router.post("/history", response_model=PracticeHistoryRead)
async def create_practice_history(payload: PracticeHistoryCreate, db: Session = Depends(get_db)):
    entry = PracticeHistory(
        category=payload.category,
        exercise=payload.exercise,
        score_before=payload.score_before,
        score_after=payload.score_after,
        recording_id=payload.recording_id,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@router.get("/history", response_model=list[PracticeHistoryRead])
async def list_practice_history(skip: int = 0, limit: int = 20, db: Session = Depends(get_db)):
    entries = (
        db.query(PracticeHistory)
        .order_by(PracticeHistory.date.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    return entries
