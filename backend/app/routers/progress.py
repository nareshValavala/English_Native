from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.progress import ProgressSummary, WeeklyProgressPoint
from app.services import progress_service

router = APIRouter(prefix="/progress", tags=["progress"])


@router.get("/weekly", response_model=list[WeeklyProgressPoint])
async def get_weekly_progress(db: Session = Depends(get_db)):
    return progress_service.weekly_progress(db)


@router.get("/summary", response_model=ProgressSummary)
async def get_progress_summary(db: Session = Depends(get_db)):
    return progress_service.progress_summary(db)
