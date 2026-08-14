from faster_whisper import WhisperModel

from app.config import get_settings

_model: WhisperModel | None = None


def get_model() -> WhisperModel:
    global _model
    if _model is None:
        settings = get_settings()
        _model = WhisperModel(
            settings.whisper_model_size,
            device=settings.whisper_device,
            compute_type=settings.whisper_compute_type,
        )
    return _model


def transcribe(audio_path: str) -> dict:
    """CPU-bound and slow — call via asyncio.to_thread from async callers."""
    model = get_model()
    segments, _info = model.transcribe(audio_path, word_timestamps=True)

    text_parts: list[str] = []
    words: list[dict] = []
    for segment in segments:
        text_parts.append(segment.text)
        if segment.words:
            for w in segment.words:
                words.append({"word": w.word, "start": w.start, "end": w.end})

    return {"text": "".join(text_parts).strip(), "words": words}
