import asyncio
import json
import mimetypes
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models import ShadowingAttempt
from app.schemas.shadowing import (
    ReferenceProfileResponse,
    ShadowingAttemptCreateResponse,
    ShadowingAttemptDetail,
)
from app.services import shadowing, tts

router = APIRouter(prefix="/shadowing", tags=["shadowing"])


def _guess_extension(file: UploadFile) -> str:
    if file.filename:
        ext = Path(file.filename).suffix
        if ext:
            return ext
    if file.content_type:
        guessed = mimetypes.guess_extension(file.content_type)
        if guessed:
            return guessed
    return ".webm"


def _to_detail(attempt: ShadowingAttempt) -> ShadowingAttemptDetail:
    return ShadowingAttemptDetail(
        id=attempt.id,
        created_at=attempt.created_at,
        passage_text=attempt.passage_text,
        status=attempt.status,
        error_message=attempt.error_message,
        reference_profile=json.loads(attempt.reference_profile),
        user_profile=json.loads(attempt.user_profile) if attempt.user_profile else None,
    )


@router.get("/reference", response_model=ReferenceProfileResponse)
async def get_reference_data(text: str = Query(..., min_length=1, max_length=2000)):
    """Piper's prosody profile for `text` (the rhythm/pitch target a
    shadowing attempt gets compared against) plus word-level timestamps (for
    live-highlighting the current word while the reference plays). Cached,
    so repeat requests for the same passage are near-instant."""
    result = await asyncio.to_thread(shadowing.get_reference, text)
    return ReferenceProfileResponse(profile=result["profile"], words=result["words"])


@router.get("/reference/audio")
async def get_reference_audio(text: str = Query(..., min_length=1, max_length=2000)):
    """The actual reference audio to play while shadowing - same cache
    entry `get_reference_data`'s profile/words were computed from (same
    text, same REFERENCE_LENGTH_SCALE), so what plays and what the live
    word-highlight timing is based on always match exactly."""
    wav_path = await asyncio.to_thread(
        tts.synthesize_piper, text, shadowing.REFERENCE_LENGTH_SCALE
    )
    return FileResponse(wav_path, media_type="audio/wav")


@router.post("", response_model=ShadowingAttemptCreateResponse, status_code=202)
async def create_attempt(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    passage_text: str | None = Form(None),
    db: Session = Depends(get_db),
):
    """`passage_text` given (Passage mode) - reference is computed now, from
    the known text. Omitted/blank (Video mode: shadowing a YouTube video or
    a free camera take) - stored with placeholder passage_text/
    reference_profile; `run_analysis` fills both in after transcribing what
    was actually said, once the audio is available."""
    settings = get_settings()

    ext = _guess_extension(file)
    video_path = settings.audio_storage_path / "shadowing_videos" / f"{uuid4()}{ext}"
    video_path.parent.mkdir(parents=True, exist_ok=True)
    contents = await file.read()
    video_path.write_bytes(contents)

    if passage_text:
        reference = await asyncio.to_thread(shadowing.get_reference, passage_text)
        reference_profile_json = json.dumps(reference["profile"])
    else:
        passage_text = ""
        reference_profile_json = "{}"

    attempt = ShadowingAttempt(
        passage_text=passage_text,
        video_path=str(video_path),
        status="pending",
        reference_profile=reference_profile_json,
    )
    db.add(attempt)
    db.commit()
    db.refresh(attempt)

    background_tasks.add_task(shadowing.run_analysis, attempt.id)

    # Shadowing videos are heavier than plain audio recordings - prune here too.
    shadowing.enforce_retention(db)

    return ShadowingAttemptCreateResponse(id=attempt.id, status=attempt.status)


@router.get("/{attempt_id}", response_model=ShadowingAttemptDetail)
async def get_attempt(attempt_id: int, db: Session = Depends(get_db)):
    attempt = db.get(ShadowingAttempt, attempt_id)
    if attempt is None:
        raise HTTPException(status_code=404, detail="Shadowing attempt not found")
    return _to_detail(attempt)


@router.get("/{attempt_id}/video")
async def get_attempt_video(attempt_id: int, db: Session = Depends(get_db)):
    attempt = db.get(ShadowingAttempt, attempt_id)
    if attempt is None:
        raise HTTPException(status_code=404, detail="Shadowing attempt not found")

    video_path = Path(attempt.video_path)
    if not video_path.is_file():
        raise HTTPException(status_code=404, detail="Video no longer exists")

    media_type = mimetypes.guess_type(video_path.name)[0] or "video/webm"
    return FileResponse(video_path, media_type=media_type)
