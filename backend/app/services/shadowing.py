"""Shadowing: play a reference passage aloud, speak along with it in real
time (the actual shadowing technique - simultaneous, not listen-then-repeat),
and compare your recorded attempt's rhythm/pitch profile against the
reference's, side by side.

The reference is always Piper reading the passage - never a third-party
speaker's audio/video, which this project can't legally download or
reprocess (see README's Third-party tools & citations). Piper's output is
something this app already owns and can freely run through
`prosody.extract_profile()`.
"""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

from app.config import get_settings
from app.services import prosody, tts

# Piper's default pace (length_scale=1.0) reads faster than natural American
# conversational speech - fine for a quick "hear this word" click, but too
# rushed to shadow along with. 1.18 (~18% slower) lands close to a measured,
# clearly-articulated native pace (similar to how VOA Learning English or a
# news anchor paces things) rather than "AI reading text quickly."
REFERENCE_LENGTH_SCALE = 1.18


def get_reference(passage_text: str) -> dict:
    """Synthesizes `passage_text` via Piper (at a natural-conversational
    pace, not Piper's default rushed one - see REFERENCE_LENGTH_SCALE) and
    returns both its prosody profile (`profile`, for the after-the-fact
    comparison chart) and word-level timestamps (`words`, via faster-whisper
    transcription of Piper's own audio - for live-highlighting the current
    word while it plays, a karaoke-style follow cue). Cached by passage text
    + voice model so repeated requests for the same passage are instant
    after the first."""
    from app.services.transcription import transcribe

    settings = get_settings()
    cache_key = hashlib.sha256(
        f"{passage_text}|{settings.piper_voice_model}|{REFERENCE_LENGTH_SCALE}".encode("utf-8")
    ).hexdigest()[:24]
    cache_json_path = settings.audio_storage_path / "shadowing_reference_cache" / f"{cache_key}.json"

    if cache_json_path.exists():
        return json.loads(cache_json_path.read_text(encoding="utf-8"))

    wav_path = tts.synthesize_piper(passage_text, length_scale=REFERENCE_LENGTH_SCALE)
    profile = prosody.extract_profile(str(wav_path))
    transcript_result = transcribe(str(wav_path))
    words = [{"word": w["word"].strip(), "start": w["start"], "end": w["end"]} for w in transcript_result["words"]]

    result = {"profile": profile, "words": words}

    cache_json_path.parent.mkdir(parents=True, exist_ok=True)
    cache_json_path.write_text(json.dumps(result), encoding="utf-8")
    return result


def analyze_attempt_audio(video_or_audio_path: Path) -> dict:
    """Extracts the audio track (pydub/ffmpeg handles this transparently
    even for a video container) and returns its prosody profile, directly
    comparable to a reference profile from `get_reference()`."""
    from app.utils.audio import convert_to_wav

    wav_path = convert_to_wav(video_or_audio_path)
    return prosody.extract_profile(str(wav_path))


async def run_analysis(attempt_id: int) -> None:
    """Background task: extract + analyze the user's recorded attempt's
    audio track. Mirrors `analysis_pipeline.run_pipeline`'s
    pending -> analyzing -> completed|failed state machine.

    Passage-mode attempts already have `reference_profile` (and
    `passage_text`) filled in at creation - this just adds `user_profile`.

    Video-mode attempts (shadowing a YouTube video / free camera take, no
    known passage text) are created with `passage_text=""` as a sentinel -
    for those, this also transcribes what the user actually said (the same
    faster-whisper pipeline the rest of the app already uses) and generates
    a Piper reference reading back those exact words, so video mode still
    gets a genuine comparison chart - without ever touching the YouTube
    video's own audio, which this app has no license to process."""
    import asyncio

    from app.database import SessionLocal
    from app.models import ShadowingAttempt
    from app.utils.audio import convert_to_wav

    db = SessionLocal()
    try:
        attempt = db.get(ShadowingAttempt, attempt_id)
        if attempt is None:
            return

        try:
            attempt.status = "analyzing"
            db.commit()

            wav_path = await asyncio.to_thread(convert_to_wav, Path(attempt.video_path))
            profile = await asyncio.to_thread(prosody.extract_profile, str(wav_path))
            attempt.user_profile = json.dumps(profile)

            if not attempt.passage_text:
                from app.services.transcription import transcribe

                transcript_result = await asyncio.to_thread(transcribe, str(wav_path))
                spoken_text = transcript_result["text"].strip()
                if spoken_text:
                    reference = await asyncio.to_thread(get_reference, spoken_text)
                    attempt.passage_text = spoken_text
                    attempt.reference_profile = json.dumps(reference["profile"])
                else:
                    # Nothing recognizable was said - leave passage_text
                    # empty and reference_profile as the placeholder; the
                    # frontend skips the comparison chart when there's no
                    # real passage text to show alongside it.
                    pass

            attempt.status = "completed"
            db.commit()
        except Exception as exc:  # noqa: BLE001 - must never leave a stuck row
            db.rollback()
            attempt.status = "failed"
            attempt.error_message = str(exc)
            db.commit()
    finally:
        db.close()


RETENTION_LIMIT = 20


def enforce_retention(db, limit: int = RETENTION_LIMIT) -> int:
    """Same rationale as `recording_cleanup.enforce_retention` - shadowing
    videos are heavier than plain audio recordings, so this matters even
    more here. Run after every upload."""
    from app.models import ShadowingAttempt

    stale = db.query(ShadowingAttempt).order_by(ShadowingAttempt.created_at.desc()).offset(limit).all()
    for attempt in stale:
        video_path = Path(attempt.video_path)
        db.delete(attempt)
        try:
            if video_path.exists():
                video_path.unlink()
        except OSError:
            pass
    if stale:
        db.commit()
    return len(stale)
