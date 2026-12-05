"""Pytest fixtures for isolated SQLite test databases and FastAPI TestClient."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from backend.database.db import init_db
from backend.main import create_app


@pytest.fixture()
def client(tmp_path, monkeypatch):
    db_file = tmp_path / "test_learnmate.db"
    monkeypatch.setenv("DATABASE_PATH", str(db_file))
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.setenv("GEMINI_MODEL", "gemini-2.5-flash")

    init_db(str(db_file))
    app = create_app()
    with TestClient(app) as test_client:
        yield test_client
