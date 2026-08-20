from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import BACKEND_DIR, get_settings
from app.database import init_db
from app.routers import health, lessons, practice, profile, progress, recordings, shadowing, sounds, tts

settings = get_settings()
app = FastAPI(title="Personal American Accent Coach")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    init_db()


app.include_router(health.router, prefix="/api")
app.include_router(recordings.router, prefix="/api")
app.include_router(practice.router, prefix="/api")
app.include_router(progress.router, prefix="/api")
app.include_router(profile.router, prefix="/api")
app.include_router(sounds.router, prefix="/api")
app.include_router(lessons.router, prefix="/api")
app.include_router(tts.router, prefix="/api")
app.include_router(shadowing.router, prefix="/api")

# Static sagittal-section reference diagrams for the Sounds page (see
# backend/assets/sagittal/ATTRIBUTION.md) - read-only reference images, not
# user data, so a plain static mount is fine (no auth/upload concerns).
app.mount(
    "/api/sagittal",
    StaticFiles(directory=BACKEND_DIR / "assets" / "sagittal"),
    name="sagittal",
)
