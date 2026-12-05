"""FastAPI entry point serving API routes and built React frontend."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from backend.config import get_settings
from backend.database.db import init_db
from backend.routes import analytics, quiz, students, tutor
from backend.services.gemini_service import (
    DEMO_UNAVAILABLE_NOTICE,
    AIServiceError,
    is_ai_configured,
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings = get_settings()
    init_db(settings.database_path)
    logger.info(
        "LearnMate AI started | ai_mode=%s | db=%s",
        "live" if is_ai_configured() else "demo",
        settings.database_path,
    )
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="LearnMate AI – Adaptive Learning Companion",
        version="1.0.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type"],
    )

    @app.exception_handler(AIServiceError)
    async def ai_error_handler(_request: Request, exc: AIServiceError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "detail": exc.message,
                "can_fallback_demo": exc.can_fallback_demo,
            },
        )

    @app.exception_handler(Exception)
    async def generic_error_handler(_request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled error in request: %s", type(exc).__name__)
        return JSONResponse(
            status_code=500,
            content={"detail": "An unexpected internal error occurred. Please try again."},
        )

    @app.get("/api/health")
    def health_check() -> dict:
        current = get_settings()
        live = is_ai_configured()
        return {
            "status": "ok",
            "ai_mode": "live" if live else "demo",
            "model": current.gemini_model if live else None,
            "demo_notice": None if live else DEMO_UNAVAILABLE_NOTICE,
            "database": "ready",
        }

    app.include_router(students.router)
    app.include_router(quiz.router)
    app.include_router(analytics.router)
    app.include_router(tutor.router)

    # Serve built React frontend in production / Cloud Run single-service deployment
    static_dir: Path = settings.static_dir
    if static_dir.exists() and (static_dir / "index.html").exists():
        assets_dir = static_dir / "assets"
        if assets_dir.exists():
            app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

        @app.get("/{full_path:path}")
        async def serve_spa(full_path: str):
            if full_path.startswith("api/"):
                return JSONResponse(status_code=404, content={"detail": "API endpoint not found."})
            candidate = (static_dir / full_path).resolve()
            if full_path and candidate.is_file() and static_dir.resolve() in candidate.parents:
                return FileResponse(str(candidate))
            return FileResponse(str(static_dir / "index.html"))

    return app


app = create_app()
