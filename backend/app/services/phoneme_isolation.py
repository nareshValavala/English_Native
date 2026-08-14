"""Isolates a single target phoneme's audio out of a correctly-pronounced
real word, for the Sounds page's "hear this sound" playback.

TTS engines can't say a bare consonant or vowel in isolation - there's no
such word in the language they were trained on, so asking Piper for a
nonsense spelling ("shh", "thuh", "zhuh") produces unreliable, often
mispronounced audio (this is the root cause behind the earlier /ʃ/, /θ/,
/ð/, /r/, /v/ mispronunciation reports). Substituting a real dictionary word
(e.g. "she" for /ʃ/) fixed the mispronunciation, but only plays the whole
word - not the isolated sound itself.

This module gets both: synthesize the real word via Piper (guaranteed
correct), run the same phoneme recognizer used for scoring recordings
(`app/services/phoneme/recognizer.py`) over that output to find exactly
where the target phoneme falls in time, then clip just that span. The
result is a short audio clip that is still, by construction, correctly
pronounced - it's a slice of real, correct speech, not a synthesized
approximation of an isolated sound.
"""
from __future__ import annotations

import hashlib
from pathlib import Path

from app.config import get_settings
from app.services import tts
from app.services.phoneme import recognizer

# Padding around the recognized phoneme span, and a floor on total clip
# length so very brief stop-consonant bursts (p/b/t/d/k/g are inherently
# short - a real isolated stop can't be "held" the way a fricative can)
# are still audible rather than clipped to a near-silent sliver.
_PAD_SECONDS = 0.03
_FADE_SECONDS = 0.01
_MIN_DURATION_SECONDS = 0.12

# The phoneme recognizer (trained on TIMIT, a corpus of naturally-spoken
# sentences) is measurably less accurate on short, single-word TTS clips -
# verified empirically: it mislabels Piper's correctly-pronounced "she" as
# starting with /ʧ/ (not /ʃ/), and "measure"'s /ʒ/ as /ʃ/ (voiced fricatives
# losing voicing in recognition is a known failure mode). The underlying
# audio is still correct (Piper said the word right); only the recognizer's
# *label* is wrong, so it's safe to accept a well-known confusable label as
# a stand-in when the exact target isn't found, rather than giving up and
# falling back to the whole word for sounds that happen to trip up this
# specific recognizer.
_CONFUSABLE_LABELS: dict[str, tuple[str, ...]] = {
    "ʃ": ("tʃ", "ʒ"),
    "ʒ": ("ʃ", "dʒ"),
    "dʒ": ("tʃ",),
    "v": ("f",),
    "f": ("v",),
    "θ": ("t", "s"),
    "ð": ("d", "z"),
}

# The recognizer's vocabulary spells affricates as single ligature
# codepoints (ʧ U+02A7, ʤ U+02A4) where this app's own data spells them as
# two-character digraphs (tʃ, dʒ) - canonicalize to the digraph form before
# any comparison so this is a non-issue rather than a labeling mismatch.
_LIGATURE_TO_DIGRAPH = {"ʧ": "tʃ", "ʤ": "dʒ"}


def isolate(words: list[str], target_ipa: str) -> Path:
    """Returns a WAV path containing just `target_ipa`'s audio, clipped out
    of Piper's synthesis of the first word in `words` it can be located in.
    Some sounds are too acoustically weak to detect in their primary example
    word alone (e.g. /h/ in "he" - a short, low-energy glottal onset - but
    the same /h/ is easily found in "ahead", where it sits between two
    vowels) - trying each of a sound's example words in turn, rather than
    hard-coding a better word per sound, means this recovers automatically
    as recognizer accuracy varies by word rather than needing manual tuning.
    Raises RuntimeError only if every word in `words` fails - callers should
    fall back to a full-word clip (using `words[0]`) in that case."""
    settings = get_settings()

    for word in words:
        cache_key = hashlib.sha256(
            f"{word}|{target_ipa}|{settings.piper_voice_model}".encode("utf-8")
        ).hexdigest()[:24]
        out_path = settings.audio_storage_path / "tts_cache" / f"isolated_{cache_key}.wav"
        if out_path.exists():
            return out_path

        word_wav = tts.synthesize_piper(word)
        phonemes = recognizer.recognize(str(word_wav))

        span = _find_target_span(phonemes, target_ipa)
        if span is not None:
            _clip(word_wav, span[0], span[1], out_path)
            return out_path

    raise RuntimeError(
        f'Could not locate /{target_ipa}/ in any of: {", ".join(words)}'
    )


def _norm(phoneme: str) -> str:
    cleaned = phoneme.strip().replace("ˈ", "").replace("ˌ", "").replace("ː", "").lower()
    return _LIGATURE_TO_DIGRAPH.get(cleaned, cleaned)


def _find_target_span(phonemes: list[dict], target_ipa: str) -> tuple[float, float] | None:
    """Finds the (start, end) span for `target_ipa` in a recognized phoneme
    timeline. Tries an exact normalized match first; for multi-character
    targets (diphthongs like "aʊ"), also tries two adjacent recognized
    phonemes whose concatenation matches, since the recognizer may emit a
    diphthong's two components as separate frames rather than one fused
    token. Falls back to loose substring containment as a last resort,
    since the recognizer's label set doesn't always match this app's IPA
    spelling exactly (minor diacritic differences)."""
    target = _norm(target_ipa)

    for p in phonemes:
        if _norm(p["phoneme"]) == target:
            return p["start"], p["end"]

    if len(target) > 1:
        for a, b in zip(phonemes, phonemes[1:]):
            if _norm(a["phoneme"]) + _norm(b["phoneme"]) == target:
                return a["start"], b["end"]

    confusables = {_norm(c) for c in _CONFUSABLE_LABELS.get(target_ipa, ())}
    if confusables:
        for p in phonemes:
            if _norm(p["phoneme"]) in confusables:
                return p["start"], p["end"]

    for p in phonemes:
        norm_p = _norm(p["phoneme"])
        if norm_p and (target in norm_p or norm_p in target):
            return p["start"], p["end"]

    return None


def _clip(src: Path, start: float, end: float, out_path: Path) -> None:
    import numpy as np
    import soundfile as sf

    audio, sample_rate = sf.read(str(src), dtype="float32")
    if audio.ndim > 1:
        audio = audio.mean(axis=1)

    lo = max(0, int((start - _PAD_SECONDS) * sample_rate))
    hi = min(len(audio), int((end + _PAD_SECONDS) * sample_rate))

    min_samples = int(_MIN_DURATION_SECONDS * sample_rate)
    if hi - lo < min_samples:
        deficit = min_samples - (hi - lo)
        lo = max(0, lo - deficit // 2)
        hi = min(len(audio), lo + min_samples)

    segment = audio[lo:hi].copy()

    fade_n = min(int(_FADE_SECONDS * sample_rate), len(segment) // 2)
    if fade_n > 0:
        segment[:fade_n] *= np.linspace(0.0, 1.0, fade_n, dtype="float32")
        segment[-fade_n:] *= np.linspace(1.0, 0.0, fade_n, dtype="float32")

    out_path.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(out_path), segment, sample_rate)
