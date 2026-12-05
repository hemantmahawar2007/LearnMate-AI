"""Student profile persistence service."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from backend.database.db import get_connection
from backend.models.schemas import StudentCreate, StudentProfile


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _row_to_profile(row) -> StudentProfile:
    return StudentProfile(
        id=row["id"],
        name=row["name"],
        learning_goal=row["learning_goal"],
        knowledge_level=row["knowledge_level"],
        preferred_subject=row["preferred_subject"],
        daily_study_minutes=row["daily_study_minutes"],
        created_at=row["created_at"],
        updated_at=row["updated_at"],
    )


def create_student(payload: StudentCreate, db_path: str | None = None) -> StudentProfile:
    student_id = str(uuid.uuid4())
    now = _now_iso()
    with get_connection(db_path) as conn:
        conn.execute(
            """
            INSERT INTO students (
                id, name, learning_goal, knowledge_level,
                preferred_subject, daily_study_minutes, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                student_id,
                payload.name,
                payload.learning_goal,
                payload.knowledge_level,
                payload.preferred_subject,
                payload.daily_study_minutes,
                now,
                now,
            ),
        )
        row = conn.execute("SELECT * FROM students WHERE id = ?", (student_id,)).fetchone()
    return _row_to_profile(row)


def get_student(student_id: str, db_path: str | None = None) -> StudentProfile | None:
    with get_connection(db_path) as conn:
        row = conn.execute("SELECT * FROM students WHERE id = ?", (student_id,)).fetchone()
    return _row_to_profile(row) if row else None


def list_students(db_path: str | None = None) -> list[StudentProfile]:
    with get_connection(db_path) as conn:
        rows = conn.execute("SELECT * FROM students ORDER BY updated_at DESC").fetchall()
    return [_row_to_profile(r) for r in rows]


def update_student(student_id: str, payload: StudentCreate, db_path: str | None = None) -> StudentProfile | None:
    now = _now_iso()
    with get_connection(db_path) as conn:
        cur = conn.execute(
            """
            UPDATE students
            SET name = ?, learning_goal = ?, knowledge_level = ?,
                preferred_subject = ?, daily_study_minutes = ?, updated_at = ?
            WHERE id = ?
            """,
            (
                payload.name,
                payload.learning_goal,
                payload.knowledge_level,
                payload.preferred_subject,
                payload.daily_study_minutes,
                now,
                student_id,
            ),
        )
        if cur.rowcount == 0:
            return None
        row = conn.execute("SELECT * FROM students WHERE id = ?", (student_id,)).fetchone()
    return _row_to_profile(row)
