import os
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

# nltk (a g2p_en dependency, used for phoneme lookup) installs an import hook that
# blocks any import resolving to a path under the process's current working
# directory, to guard against CWD module-hijacking. Since this project's venv lives
# inside the project folder (which is also the server's cwd), the hook flags its own
# site-packages as suspicious. There's no real hijack risk here, so disable it before
# nltk/g2p_en are ever imported (must happen this early - it's read at import time).
os.environ.setdefault("NLTK_DISABLE_IMPORT_SECURITY", "1")

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env", extra="ignore")

    phoneme_model_name: str = "vitouphy/wav2vec2-xls-r-300m-timit-phoneme"
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3.2"
    enable_coaching_text_llm: bool = True

    whisper_model_size: str = "small"
    whisper_device: str = "cpu"
    whisper_compute_type: str = "int8"

    audio_storage_dir: str = "storage/audio"
    database_path: str = "storage/accent_coach.db"

    frontend_origin: str = "http://localhost:5173"

    target_accent: str = "General American English"

    # VibeVoice runs as a separate, persistent local HTTP server (started
    # from an unrelated project - see D:\Inspire_pipeline\tools\vibevoice\
    # server.py; the model takes ~1hr to load, so nothing here starts or
    # manages that process, it just calls it if already running). Used only
    # for the "Listen" convenience feature - never for analysis, and always
    # with a browser-TTS fallback if this server isn't reachable.
    vibevoice_api_url: str = "http://127.0.0.1:8799"
    vibevoice_default_voice: str = "echo"

    # Piper TTS - bundled directly in this project (backend/tools/piper/,
    # backend/assets/piper-voices/), the reliable always-available default
    # since it loads/synthesizes in under a second, unlike VibeVoice.
    piper_voice_model: str = "en_US-lessac-high"

    @property
    def audio_storage_path(self) -> Path:
        path = BACKEND_DIR / self.audio_storage_dir
        path.mkdir(parents=True, exist_ok=True)
        return path

    @property
    def piper_exe(self) -> Path:
        return BACKEND_DIR / "tools" / "piper" / "piper.exe"

    @property
    def piper_voice_model_path(self) -> Path:
        return BACKEND_DIR / "assets" / "piper-voices" / f"{self.piper_voice_model}.onnx"

    @property
    def voices_dir(self) -> Path:
        return BACKEND_DIR / "assets" / "voices"

    def voice_reference_path(self, name: str) -> Path | None:
        candidate = self.voices_dir / f"{name}.wav"
        return candidate if candidate.is_file() else None

    @property
    def database_url(self) -> str:
        db_path = BACKEND_DIR / self.database_path
        db_path.parent.mkdir(parents=True, exist_ok=True)
        return f"sqlite:///{db_path.as_posix()}"


@lru_cache
def get_settings() -> Settings:
    return Settings()
