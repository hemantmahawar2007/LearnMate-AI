"""Adaptive AI Tutor conversation persistence and context orchestration."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from backend.database.db import get_connection
from backend.models.schemas import (
    StudentProfile,
    TutorChatRequest,
    TutorChatResponse,
    TutorMessageRecord,
)
from backend.services.gemini_service import generate_tutor_reply
from backend.services.weakness_service import analyze_student_performance


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _row_to_record(row) -> TutorMessageRecord:
    return TutorMessageRecord(
        id=row["id"],
        role=row["role"],
        content=row["content"],
        subject=row["subject"],
        topic=row["topic"],
        level=row["level"],
        mode=row["mode"],
        created_at=row["created_at"],
    )


def get_tutor_history(student_id: str, limit: int = 30, db_path: str | None = None) -> list[TutorMessageRecord]:
    with get_connection(db_path) as conn:
        rows = conn.execute(
            """
            SELECT * FROM (
                SELECT * FROM tutor_messages
                WHERE student_id = ?
                ORDER BY created_at DESC
                LIMIT ?
            ) sub
            ORDER BY created_at ASC
            """,
            (student_id, limit),
        ).fetchall()
    return [_row_to_record(r) for r in rows]


def clear_tutor_history(student_id: str, db_path: str | None = None) -> None:
    with get_connection(db_path) as conn:
        conn.execute("DELETE FROM tutor_messages WHERE student_id = ?", (student_id,))


def handle_tutor_chat(
    student: StudentProfile,
    payload: TutorChatRequest,
    db_path: str | None = None,
) -> TutorChatResponse:
    """Persist user question, query Gemini (or labeled Demo Mode) with full context, and store reply."""
    history_records = get_tutor_history(student.id, limit=12, db_path=db_path)
    history = [{"role": r.role, "content": r.content} for r in history_records]
    weakness_report = analyze_student_performance(student.id, db_path=db_path)

    reply_text, mode, demo_notice = generate_tutor_reply(
        student=student,
        subject=payload.subject,
        topic=payload.topic,
        level=payload.level,
        user_message=payload.message,
        hint_first=payload.hint_first,
        history=history,
        weakness_report=weakness_report,
        allow_demo_fallback=payload.allow_demo_fallback,
    )

    user_id = str(uuid.uuid4())
    assistant_id = str(uuid.uuid4())
    user_ts = _now_iso()
    assistant_ts = _now_iso()

    with get_connection(db_path) as conn:
        conn.execute(
            """
            INSERT INTO tutor_messages (id, student_id, subject, topic, level, role, content, mode, created_at)
            VALUES (?, ?, ?, ?, ?, 'user', ?, ?, ?)
            """,
            (user_id, student.id, payload.subject, payload.topic, payload.level, payload.message, mode, user_ts),
        )
        conn.execute(
            """
            INSERT INTO tutor_messages (id, student_id, subject, topic, level, role, content, mode, created_at)
            VALUES (?, ?, ?, ?, ?, 'assistant', ?, ?, ?)
            """,
            (assistant_id, student.id, payload.subject, payload.topic, payload.level, reply_text, mode, assistant_ts),
        )

    return TutorChatResponse(
        user_message=TutorMessageRecord(
            id=user_id,
            role="user",
            content=payload.message,
            subject=payload.subject,
            topic=payload.topic,
            level=payload.level,
            mode=mode,
            created_at=user_ts,
        ),
        assistant_message=TutorMessageRecord(
            id=assistant_id,
            role="assistant",
            content=reply_text,
            subject=payload.subject,
            topic=payload.topic,
            level=payload.level,
            mode=mode,
            created_at=assistant_ts,
        ),
        mode=mode,
        demo_notice=demo_notice,
    )
