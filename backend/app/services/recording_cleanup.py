"""Shared audio-file + DB-row cleanup for recordings.

Each recording is a full WAV file on disk, not just a DB row, so unbounded
history has a real disk-usage cost. Used by three call sites that all need
the same "unlink the audio file, then delete the row" behavior: the single
`DELETE /recordings/{id}` endpoint, the retention cap (`enforce_retention`,
run after every upload so history never grows unbounded), and the Profile
page's full reset (`delete_all`).
"""
from __future__ import annotations

from pathlib import Path

from sqlalchemy.orm import Session

from app.models import Recording

RETENTION_LIMIT = 20


def delete_recording(db: Session, recording: Recording) -> None:
    """Deletes one recording's DB row (cascading to its issues, via
    `Recording.issues`'s `cascade="all, delete-orphan"`) and unlinks its
    audio file. Does not commit - callers commit once after all deletions
    in a batch, so a retention sweep of N stale recordings is one commit,
    not N."""
    audio_path = Path(recording.audio_path)
    db.delete(recording)
    try:
        if audio_path.exists():
            audio_path.unlink()
    except OSError:
        pass  # best-effort - a missing/locked file shouldn't block the DB cleanup


def enforce_retention(db: Session, limit: int = RETENTION_LIMIT) -> int:
    """Keeps only the `limit` most recent recordings (by created_at, across
    both ordinary Record/Practice recordings and Lessons drill attempts -
    `LessonMastery` only stores aggregate counters, not references to
    specific Recording rows, so pruning old attempts never breaks lesson
    progress). Returns how many were deleted."""
    stale = db.query(Recording).order_by(Recording.created_at.desc()).offset(limit).all()
    for recording in stale:
        delete_recording(db, recording)
    if stale:
        db.commit()
    return len(stale)


def delete_all(db: Session) -> int:
    """Deletes every recording and its audio file - the Profile page's
    "reset" action. Returns how many were deleted."""
    recordings = db.query(Recording).all()
    for recording in recordings:
        delete_recording(db, recording)
    if recordings:
        db.commit()
    return len(recordings)
