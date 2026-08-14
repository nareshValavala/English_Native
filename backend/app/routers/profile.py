from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.progress import AccentProfile
from app.services.profile_service import get_accent_profile

router = APIRouter(prefix="/profile", tags=["profile"])


@router.get("/accent-profile", response_model=AccentProfile)
async def get_profile(db: Session = Depends(get_db)):
    return get_accent_profile(db)
