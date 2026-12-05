"""Application configuration loaded from environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent

# Load .env explicitly from project root if present (safe no-op in production where env vars are injected)
load_dotenv(dotenv_path=BASE_DIR / ".env")


@dataclass(frozen=True)
class Settings:
    """Immutable runtime settings."""

    gemini_api_key: str
    gemini_model: str
    database_path: str
    port: int
    allowed_origins: list[str]
    static_dir: Path


def get_settings() -> Settings:
    """Read fresh settings from environment variables."""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if api_key == "your_gemini_api_key_here":
        api_key = ""

    model = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip() or "gemini-3.5-flash-lite"
    db_path = os.getenv("DATABASE_PATH", str(BASE_DIR / "data" / "learnmate.db")).strip()
    port = int(os.getenv("PORT", "8080"))
    raw_origins = os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8080",
    )
    origins = [o.strip() for o in raw_origins.split(",") if o.strip()]

    return Settings(
        gemini_api_key=api_key,
        gemini_model=model,
        database_path=db_path,
        port=port,
        allowed_origins=origins,
        static_dir=BASE_DIR / "frontend" / "dist",
    )
