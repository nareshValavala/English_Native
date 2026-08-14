import asyncio

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import FileResponse

from app.config import get_settings
from app.services import lipsync, phoneme_isolation, tts

router = APIRouter(prefix="/tts", tags=["tts"])


def _resolve_reference(voice: str | None):
    """VibeVoice-specific reference clip, used only as an opportunistic
    upgrade in `tts.synthesize()`. Unlike before, an unknown/missing voice
    no longer 400s the request - it just means the VibeVoice attempt is
    skipped and Piper (which needs no reference) answers instead."""
    settings = get_settings()
    voice_name = voice or settings.vibevoice_default_voice
    return settings.voice_reference_path(voice_name)


@router.get("/status")
async def tts_status():
    """Reports VibeVoice's specific availability, for an optional upfront
    UI indicator. Doesn't reflect overall TTS availability - Piper is bundled
    and available essentially always, so `GET /tts` itself very rarely fails."""
    return {"available": await asyncio.to_thread(tts.is_available)}


@router.get("")
async def synthesize_speech(
    text: str = Query(..., min_length=1, max_length=2000),
    voice: str = Query(default=None),
):
    reference = _resolve_reference(voice)
    try:
        out_path = await asyncio.to_thread(tts.synthesize, text, reference)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    return FileResponse(out_path, media_type="audio/wav")


@router.get("/isolated")
async def synthesize_isolated_sound(
    words: list[str] = Query(..., min_length=1),
    ipa: str = Query(..., min_length=1, max_length=10),
):
    """Returns a short WAV clip of just `ipa`'s sound, extracted from Piper's
    (guaranteed-correct) pronunciation of the first of `words` it can be
    found in - see `app/services/phoneme_isolation.py` for why this exists:
    no TTS engine can say a bare phoneme on its own, and some sounds need a
    specific word (not just any word containing the sound) for the
    recognizer to reliably locate them. Falls back to `words[0]`'s full-word
    clip if none of `words` work, rather than erroring out - a whole
    correctly-pronounced word is still strictly better than nothing."""
    try:
        out_path = await asyncio.to_thread(phoneme_isolation.isolate, words, ipa)
    except RuntimeError:
        try:
            out_path = await asyncio.to_thread(tts.synthesize_piper, words[0])
        except RuntimeError as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc

    return FileResponse(out_path, media_type="audio/wav")


@router.get("/visemes")
async def synthesize_visemes(
    text: str = Query(..., min_length=1, max_length=2000),
    voice: str = Query(default=None),
):
    """Returns a timestamped mouth-shape (viseme) timeline for `text`, for
    animating the mouth diagram in sync with the audio `GET /tts` returns
    for the same (text, voice) pair - both resolve to the same cached WAV
    file server-side, so the timeline lines up with what actually plays.
    Requires local Rhubarb Lip Sync (for the analysis itself) plus whichever
    engine `tts.synthesize()` used for the audio - fails with a clear 503
    only if that combination isn't available; the frontend simply doesn't
    animate in that case rather than breaking playback."""
    reference = _resolve_reference(voice)
    try:
        wav_path = await asyncio.to_thread(tts.synthesize, text, reference)
        cues = await asyncio.to_thread(lipsync.get_visemes, wav_path, text)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    return {"cues": cues}
