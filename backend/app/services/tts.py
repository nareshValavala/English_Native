"""Text-to-speech for the "Listen" convenience feature (hear a prompt/
practice passage spoken aloud). Deliberately NOT part of the analysis
pipeline - only ever sends short prompt/practice text (never a user
recording) to a voice engine, purely so the user has something to listen to
before/while practicing.

Two local engines, tried in order:

1. VibeVoice - natural, reference-voice-conditioned, but runs as a separate
   persistent process from an unrelated project that takes close to an hour
   to cold-start (see D:\\Inspire_pipeline\\tools\\vibevoice\\server.py).
   Nothing here starts or manages that process; it's used opportunistically
   if already running, and fails fast (not a long hang) otherwise.
2. Piper TTS - bundled directly in this project (backend/tools/piper/,
   MIT-licensed prebuilt binary + an MIT-licensed voice model in
   backend/assets/piper-voices/). Loads in under a second, synthesizes in
   under a second, so it's the reliable default rather than something the
   user has to remember to keep running. This is what actually answers
   `synthesize()` almost all of the time.

If both fail (e.g. Piper's binary is missing on a machine that hasn't set
up this project fully), the frontend falls back further to the browser's
built-in speechSynthesis - `synthesize()` only raises once every local
option has been tried.
"""
from __future__ import annotations

import hashlib
import json
import subprocess
import urllib.error
import urllib.request
from pathlib import Path

from app.config import get_settings

_HEALTH_TIMEOUT = 2
_GENERATE_TIMEOUT = 180  # generation is seconds once VibeVoice is warm; generous margin for long text
_PIPER_TIMEOUT = 30


def is_available() -> bool:
    """VibeVoice-specific check, kept for the frontend's optional upfront
    status display - `synthesize()` itself doesn't need this, since it
    always has the Piper fallback."""
    settings = get_settings()
    try:
        with urllib.request.urlopen(
            f"{settings.vibevoice_api_url}/health", timeout=_HEALTH_TIMEOUT
        ) as resp:
            data = json.loads(resp.read())
            return bool(data.get("ready"))
    except Exception:
        return False


def synthesize(text: str, reference_wav: Path | None = None) -> Path:
    """Returns the path to a synthesized WAV file for `text`. Tries
    VibeVoice first (if `reference_wav` is given and the server is up),
    then falls back to Piper. Raises RuntimeError only if both fail.

    Checks both engines' caches first (fast, no network) before any live
    attempt, so a previously-heard word/passage returns instantly regardless
    of whether VibeVoice happens to be running right now - only genuinely
    new text pays for a live generation attempt.

    For new text, checks `is_available()` (capped at `_HEALTH_TIMEOUT`
    seconds) before attempting the real generate call, rather than just
    trying and catching a failure - measured on Windows, connecting to the
    closed VibeVoice port doesn't fail fast with a connection-refused RST,
    it silently hangs until timeout. `_synthesize_vibevoice`'s own
    generate() call uses a 180s timeout (needed for genuinely long
    generations once the server IS up), so without this pre-check, every
    fallback would risk a 180s hang instead of the bounded ~2s this adds.
    """
    settings = get_settings()

    if reference_wav is not None:
        vibevoice_cached = _cache_path("vibevoice", f"{text}|{reference_wav}")
        if vibevoice_cached.exists():
            return vibevoice_cached

    piper_cached = _cache_path("piper", f"{text}|{settings.piper_voice_model}")
    if piper_cached.exists():
        return piper_cached

    if reference_wav is not None and is_available():
        try:
            return _synthesize_vibevoice(text, reference_wav)
        except RuntimeError:
            pass
    return synthesize_piper(text)


def _cache_path(engine: str, cache_components: str) -> Path:
    settings = get_settings()
    cache_key = hashlib.sha256(cache_components.encode("utf-8")).hexdigest()[:24]
    out_dir = settings.audio_storage_path / "tts_cache"
    out_dir.mkdir(parents=True, exist_ok=True)
    return out_dir / f"{engine}_{cache_key}.wav"


def _synthesize_vibevoice(text: str, reference_wav: Path) -> Path:
    settings = get_settings()

    out_path = _cache_path("vibevoice", f"{text}|{reference_wav}")
    if out_path.exists():
        return out_path

    payload = {
        "text": text,
        "reference": str(reference_wav.resolve()),
        "out": str(out_path.resolve()),
    }
    req = urllib.request.Request(
        f"{settings.vibevoice_api_url}/generate",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=_GENERATE_TIMEOUT) as resp:
            json.loads(resp.read())
    except urllib.error.HTTPError as e:
        try:
            body = json.loads(e.read())
            detail = body.get("error", str(e))
        except Exception:
            detail = str(e)
        raise RuntimeError(f"VibeVoice generation failed: {detail}") from e
    except urllib.error.URLError as e:
        raise RuntimeError(
            f"VibeVoice server not reachable at {settings.vibevoice_api_url}: {e}"
        ) from e

    if not out_path.exists():
        raise RuntimeError("VibeVoice server reported success but wrote no output file")
    return out_path


def synthesize_piper(text: str, length_scale: float = 1.0) -> Path:
    """Public entry point for callers that specifically need Piper (not
    whichever engine `synthesize()` happens to pick) - e.g.
    `app/services/phoneme_isolation.py`, which needs a guaranteed-correct
    real-word pronunciation to extract a single phoneme's audio from, and
    doesn't want a VibeVoice-specific artifact in that source clip.

    `length_scale` is Piper's own phoneme-duration multiplier (1.0 = the
    model's default pace; higher = slower). Piper's default reads noticeably
    faster than natural conversational American English - fine for a quick
    "hear this word" click, but too rushed to actually shadow, so
    `app/services/shadowing.py` passes a higher value for its reference
    audio specifically. Left at 1.0 everywhere else (unchanged behavior)."""
    return _synthesize_piper(text, length_scale)


def _synthesize_piper(text: str, length_scale: float = 1.0) -> Path:
    settings = get_settings()

    out_path = _cache_path("piper", f"{text}|{settings.piper_voice_model}|{length_scale}")
    if out_path.exists():
        return out_path

    if not settings.piper_exe.is_file():
        raise RuntimeError(f"Piper TTS binary not found at {settings.piper_exe}")
    if not settings.piper_voice_model_path.is_file():
        raise RuntimeError(f"Piper voice model not found at {settings.piper_voice_model_path}")

    try:
        result = subprocess.run(
            [
                str(settings.piper_exe),
                "-m", str(settings.piper_voice_model_path),
                "-f", str(out_path),
                "--length_scale", str(length_scale),
                "--sentence_silence", "0.35",
            ],
            input=text,
            capture_output=True,
            text=True,
            timeout=_PIPER_TIMEOUT,
        )
        if result.returncode != 0:
            raise RuntimeError(f"Piper TTS failed: {result.stderr.strip()}")
    except subprocess.TimeoutExpired as e:
        raise RuntimeError("Piper TTS timed out") from e

    if not out_path.exists():
        raise RuntimeError("Piper TTS reported success but wrote no output file")
    return out_path
