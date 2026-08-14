import hashlib
import json
import mimetypes
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse
from pydub import AudioSegment
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models import Recording
from app.schemas.recording import (
    IssueRead,
    RecordingCreateResponse,
    RecordingDetail,
    RecordingListItem,
)
from app.services.analysis_pipeline import run_pipeline
from app.services.recording_cleanup import delete_all
from app.services.recording_cleanup import delete_recording as delete_recording_row
from app.services.recording_cleanup import enforce_retention
from app.utils.audio import clip_wav, convert_to_wav

router = APIRouter(prefix="/recordings", tags=["recordings"])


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


def _issue_to_read(issue) -> IssueRead:
    try:
        practice_words = json.loads(issue.practice_words) if issue.practice_words else []
    except (json.JSONDecodeError, TypeError):
        practice_words = []
    return IssueRead(
        id=issue.id,
        recording_id=issue.recording_id,
        word=issue.word,
        category=issue.category,
        problem=issue.problem,
        severity_score=issue.severity_score,
        american_version=issue.american_version,
        practice_words=practice_words,
        practice_sentence=issue.practice_sentence,
        recommendation=issue.recommendation,
        word_start=issue.word_start,
        word_end=issue.word_end,
    )


@router.post("", response_model=RecordingCreateResponse, status_code=202)
async def create_recording(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    prompt_text: str | None = Form(None),
    lesson_category: str | None = Form(None),
    db: Session = Depends(get_db),
):
    settings = get_settings()

    ext = _guess_extension(file)
    raw_path = settings.audio_storage_path / f"{uuid4()}_raw{ext}"
    contents = await file.read()
    raw_path.write_bytes(contents)

    wav_path = convert_to_wav(raw_path)

    duration_seconds = len(AudioSegment.from_file(wav_path)) / 1000.0

    recording = Recording(
        prompt_text=prompt_text,
        audio_path=str(wav_path),
        duration_seconds=duration_seconds,
        status="pending",
        lesson_category=lesson_category,
    )
    db.add(recording)
    db.commit()
    db.refresh(recording)

    background_tasks.add_task(run_pipeline, recording.id)

    # Each recording is a full WAV on disk, not just a DB row - cap history
    # here rather than letting it grow unbounded and eat disk space.
    enforce_retention(db)

    return RecordingCreateResponse(id=recording.id, status=recording.status)


@router.get("", response_model=list[RecordingListItem])
async def list_recordings(skip: int = 0, limit: int = 20, db: Session = Depends(get_db)):
    recordings = (
        db.query(Recording)
        .order_by(Recording.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    return recordings


@router.get("/{recording_id}", response_model=RecordingDetail)
async def get_recording(recording_id: int, db: Session = Depends(get_db)):
    recording = db.get(Recording, recording_id)
    if recording is None:
        raise HTTPException(status_code=404, detail="Recording not found")

    return RecordingDetail(
        id=recording.id,
        created_at=recording.created_at,
        prompt_text=recording.prompt_text,
        audio_path=recording.audio_path,
        duration_seconds=recording.duration_seconds,
        transcript=recording.transcript,
        overall_score=recording.overall_score,
        status=recording.status,
        error_message=recording.error_message,
        issues=[_issue_to_read(issue) for issue in recording.issues],
    )


@router.get("/{recording_id}/audio")
async def get_recording_audio(
    recording_id: int,
    start: float | None = Query(default=None, ge=0),
    end: float | None = Query(default=None, ge=0),
    db: Session = Depends(get_db),
):
    """Serves the user's own recorded audio - the full clip by default, or
    just one word's span if `start`/`end` are given (from that word's
    `PronunciationIssue.word_start`/`word_end`). This is what lets the
    Feedback Dashboard offer "hear mine" alongside "hear it correctly" -
    the latter is synthesized (see /api/tts), this one is genuinely the
    user's own voice."""
    recording = db.get(Recording, recording_id)
    if recording is None:
        raise HTTPException(status_code=404, detail="Recording not found")

    audio_path = Path(recording.audio_path)
    if not audio_path.is_file():
        raise HTTPException(status_code=404, detail="Audio file no longer exists")

    if start is None and end is None:
        return FileResponse(audio_path, media_type="audio/wav")

    if start is None or end is None or end <= start:
        raise HTTPException(
            status_code=400, detail="Both start and end are required, and end must be after start"
        )

    settings = get_settings()
    cache_key = hashlib.sha256(f"{recording_id}|{start}|{end}".encode("utf-8")).hexdigest()[:24]
    clipped_path = settings.audio_storage_path / "word_clip_cache" / f"{cache_key}.wav"
    if not clipped_path.exists():
        clip_wav(audio_path, start, end, clipped_path)

    return FileResponse(clipped_path, media_type="audio/wav")


@router.delete("", status_code=200)
async def delete_all_recordings(db: Session = Depends(get_db)):
    """The Profile page's "reset" action - deletes every recording and its
    audio file. Irreversible; the frontend confirms before calling this."""
    count = delete_all(db)
    return {"deleted": count}


@router.delete("/{recording_id}", status_code=204)
async def delete_one_recording(recording_id: int, db: Session = Depends(get_db)):
    recording = db.get(Recording, recording_id)
    if recording is None:
        raise HTTPException(status_code=404, detail="Recording not found")

    delete_recording_row(db, recording)
    db.commit()
    return None
