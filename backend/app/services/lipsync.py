"""Client for the local Rhubarb Lip Sync binary (MIT licensed, bundled under
`backend/tools/` - see tools/RHUBARB_LICENSE.md), used only to animate the
"Listen" mouth diagram in sync with generated speech. Like `tts.py`, this is
never part of the analysis pipeline - it only ever processes already-
generated prompt/practice audio, never a user's recorded voice.

Runs entirely locally (no network) - unlike `tts.py`'s VibeVoice dependency,
there's no "is it running" check needed here, just "is the binary present."
"""
from __future__ import annotations

import json
import subprocess
import tempfile
from pathlib import Path

from app.config import BACKEND_DIR

RHUBARB_EXE = BACKEND_DIR / "tools" / "rhubarb.exe"
_TIMEOUT_SECONDS = 60


def is_available() -> bool:
    return RHUBARB_EXE.is_file()


def get_visemes(wav_path: Path, dialog_text: str | None = None) -> list[dict]:
    """Returns [{"start": float, "end": float, "value": "A".."X"}, ...] mouth
    cues for `wav_path`. Cached alongside the WAV (deterministic for a given
    audio file) so repeated requests for the same generated audio don't
    re-run the analysis. `dialog_text` (the exact text that was
    synthesized - we always know this, since we generated the audio
    ourselves) is passed via Rhubarb's `-d` flag, which the tool's own docs
    say "will usually lead to more reliable mouth animation" versus letting
    it guess the words from audio alone.
    """
    cache_path = wav_path.with_suffix(".visemes.json")
    if cache_path.exists():
        data = json.loads(cache_path.read_text(encoding="utf-8"))
        return data.get("mouthCues", [])

    if not is_available():
        raise RuntimeError(f"Rhubarb Lip Sync binary not found at {RHUBARB_EXE}")

    args = [str(RHUBARB_EXE), "-r", "pocketSphinx", "-f", "json", "-o", str(cache_path)]

    dialog_path: Path | None = None
    if dialog_text and dialog_text.strip():
        with tempfile.NamedTemporaryFile(
            mode="w", suffix=".txt", delete=False, encoding="utf-8"
        ) as f:
            f.write(dialog_text)
            dialog_path = Path(f.name)
        args += ["-d", str(dialog_path)]

    args.append(str(wav_path))

    try:
        result = subprocess.run(
            args, capture_output=True, text=True, timeout=_TIMEOUT_SECONDS
        )
        if result.returncode != 0:
            raise RuntimeError(f"Rhubarb Lip Sync failed: {result.stderr.strip()}")
    finally:
        if dialog_path is not None:
            dialog_path.unlink(missing_ok=True)

    data = json.loads(cache_path.read_text(encoding="utf-8"))
    return data.get("mouthCues", [])
