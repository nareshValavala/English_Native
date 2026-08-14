"""Smoke test for app.services.phoneme.recognizer.recognize().

Only checks structural correctness (doesn't crash, returns the expected
list-of-dicts shape) using a short synthetic tone - not phonetic correctness
(a sine tone has no real phonemes in it). Skips gracefully if torch/
transformers/pydub aren't installed in the current environment. Note: the
first time this runs against a fresh Hugging Face cache, `recognize()` will
trigger a one-time model download (~1GB) - same as any other real use of the
recognizer, not specific to this test.
"""
import pytest

pytest.importorskip("torch")
pytest.importorskip("transformers")
pydub = pytest.importorskip("pydub")


def _make_synthetic_wav(tmp_path) -> str:
    from pydub.generators import Sine

    tone = Sine(220).to_audio_segment(duration=500)  # 0.5s @ 220Hz
    tone = tone.set_channels(1).set_frame_rate(16000).set_sample_width(2)
    path = tmp_path / "tone.wav"
    tone.export(path, format="wav")
    return str(path)


def test_recognize_returns_expected_shape(tmp_path):
    from app.services.phoneme.recognizer import recognize

    wav_path = _make_synthetic_wav(tmp_path)
    result = recognize(wav_path)

    assert isinstance(result, list)
    for entry in result:
        assert isinstance(entry, dict)
        assert set(entry.keys()) == {"phoneme", "start", "end"}
        assert isinstance(entry["phoneme"], str)
        assert isinstance(entry["start"], float)
        assert isinstance(entry["end"], float)
        assert entry["end"] >= entry["start"]
