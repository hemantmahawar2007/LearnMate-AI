"""Diagnostic quiz generation, secure storage, and deterministic evaluation."""

from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone

from fastapi import HTTPException

from backend.database.db import get_connection
from backend.models.schemas import (
    EvaluatedQuestionResult,
    PublicQuizQuestion,
    QuizGenerateRequest,
    QuizGenerateResponse,
    QuizSubmitRequest,
    QuizSubmitResponse,
    StudentProfile,
)
from backend.services.gemini_service import generate_quiz, is_ai_configured
from backend.services.recommendation_service import refresh_recommendations


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _get_recent_questions(
    student_id: str,
    subject: str,
    db_path: str | None = None,
    limit: int = 40,
) -> tuple[list[str], int]:
    """Fetch recent question texts and prior quiz count for this student & subject."""
    with get_connection(db_path) as conn:
        rows = conn.execute(
            """
            SELECT qq.question_text
            FROM quiz_questions qq
            JOIN quizzes q ON q.id = qq.quiz_id
            WHERE q.student_id = ? AND LOWER(q.subject) = LOWER(?)
            ORDER BY q.created_at DESC, qq.question_index ASC
            LIMIT ?
            """,
            (student_id, subject, limit),
        ).fetchall()
        count_row = conn.execute(
            """
            SELECT COUNT(*) AS cnt
            FROM quizzes
            WHERE student_id = ? AND LOWER(subject) = LOWER(?)
            """,
            (student_id, subject),
        ).fetchone()
    return [r["question_text"] for r in rows], int(count_row["cnt"] if count_row else 0)


def create_diagnostic_quiz(
    student: StudentProfile,
    payload: QuizGenerateRequest,
    db_path: str | None = None,
) -> QuizGenerateResponse:
    """Generate a 5-question quiz, store answers server-side only, and return safe public questions."""
    recent_questions, prior_count = _get_recent_questions(
        student.id, payload.subject, db_path=db_path
    )
    generated_quiz, mode, demo_notice = generate_quiz(
        subject=payload.subject,
        topic=payload.topic,
        difficulty=payload.difficulty,
        student_level=student.knowledge_level,
        allow_demo_fallback=payload.allow_demo_fallback,
        recent_questions=recent_questions,
        attempt_number=prior_count + 1,
    )

    quiz_id = str(uuid.uuid4())
    now = _now_iso()
    public_questions: list[PublicQuizQuestion] = []

    with get_connection(db_path) as conn:
        conn.execute(
            """
            INSERT INTO quizzes (id, student_id, subject, topic, difficulty, mode, submitted, created_at)
            VALUES (?, ?, ?, ?, ?, ?, 0, ?)
            """,
            (quiz_id, student.id, payload.subject, payload.topic, payload.difficulty, mode, now),
        )

        for idx, q in enumerate(generated_quiz.questions):
            q_id = str(uuid.uuid4())
            conn.execute(
                """
                INSERT INTO quiz_questions (
                    id, quiz_id, question_index, question_text, options_json,
                    correct_index, explanation, subtopic
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    q_id,
                    quiz_id,
                    idx,
                    q.question_text,
                    json.dumps(q.options),
                    q.correct_index,
                    q.explanation,
                    q.subtopic,
                ),
            )
            public_questions.append(
                PublicQuizQuestion(
                    id=q_id,
                    question_index=idx,
                    question_text=q.question_text,
                    options=q.options,
                    subtopic=q.subtopic,
                )
            )

    return QuizGenerateResponse(
        quiz_id=quiz_id,
        student_id=student.id,
        subject=payload.subject,
        topic=payload.topic,
        difficulty=payload.difficulty,
        mode=mode,
        demo_notice=demo_notice,
        questions=public_questions,
    )


def evaluate_quiz_submission(
    quiz_id: str,
    payload: QuizSubmitRequest,
    student: StudentProfile,
    db_path: str | None = None,
) -> QuizSubmitResponse:
    """Deterministically evaluate submitted answers against server-stored ground truth."""
    with get_connection(db_path) as conn:
        quiz_row = conn.execute("SELECT * FROM quizzes WHERE id = ?", (quiz_id,)).fetchone()
        if not quiz_row:
            raise HTTPException(status_code=404, detail="Quiz not found.")
        if quiz_row["student_id"] != payload.student_id:
            raise HTTPException(status_code=403, detail="Quiz does not belong to this student.")
        if int(quiz_row["submitted"]) == 1:
            raise HTTPException(status_code=409, detail="This quiz has already been submitted.")

        question_rows = conn.execute(
            """
            SELECT * FROM quiz_questions
            WHERE quiz_id = ?
            ORDER BY question_index ASC
            """,
            (quiz_id,),
        ).fetchall()

        if len(question_rows) != 5:
            raise HTTPException(status_code=500, detail="Stored quiz integrity check failed.")

        expected_ids = {r["id"] for r in question_rows}
        submitted_map = {a.question_id: a.selected_index for a in payload.answers}

        if len(submitted_map) != 5 or set(submitted_map.keys()) != expected_ids:
            raise HTTPException(
                status_code=400,
                detail="Submission must include exactly one answer for each of the 5 quiz questions.",
            )

        attempt_id = str(uuid.uuid4())
        completed_at = _now_iso()
        score = 0
        results: list[EvaluatedQuestionResult] = []
        answer_records: list[tuple] = []

        for q in question_rows:
            selected_idx = submitted_map[q["id"]]
            correct_idx = int(q["correct_index"])
            is_correct = selected_idx == correct_idx
            if is_correct:
                score += 1

            options = json.loads(q["options_json"])
            results.append(
                EvaluatedQuestionResult(
                    question_id=q["id"],
                    question_index=int(q["question_index"]),
                    question_text=q["question_text"],
                    options=options,
                    subtopic=q["subtopic"],
                    selected_index=selected_idx,
                    correct_index=correct_idx,
                    is_correct=is_correct,
                    explanation=q["explanation"],
                )
            )
            answer_records.append(
                (
                    str(uuid.uuid4()),
                    attempt_id,
                    q["id"],
                    payload.student_id,
                    quiz_row["subject"],
                    quiz_row["topic"],
                    q["subtopic"],
                    selected_idx,
                    correct_idx,
                    1 if is_correct else 0,
                )
            )

        total_questions = len(question_rows)
        percentage = round((score / total_questions) * 100.0, 1)

        conn.execute("UPDATE quizzes SET submitted = 1 WHERE id = ?", (quiz_id,))
        conn.execute(
            """
            INSERT INTO quiz_attempts (
                id, quiz_id, student_id, subject, topic, difficulty,
                score, total_questions, percentage, mode, completed_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                attempt_id,
                quiz_id,
                payload.student_id,
                quiz_row["subject"],
                quiz_row["topic"],
                quiz_row["difficulty"],
                score,
                total_questions,
                percentage,
                quiz_row["mode"],
                completed_at,
            ),
        )
        conn.executemany(
            """
            INSERT INTO quiz_answers (
                id, attempt_id, question_id, student_id, subject, topic,
                subtopic, selected_index, correct_index, is_correct
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            answer_records,
        )

    # Refresh learning path recommendations immediately based on new real evidence
    refresh_recommendations(student, use_ai=is_ai_configured(), db_path=db_path)

    return QuizSubmitResponse(
        attempt_id=attempt_id,
        quiz_id=quiz_id,
        student_id=payload.student_id,
        subject=quiz_row["subject"],
        topic=quiz_row["topic"],
        difficulty=quiz_row["difficulty"],
        score=score,
        total_questions=total_questions,
        percentage=percentage,
        mode=quiz_row["mode"],
        completed_at=completed_at,
        results=results,
    )


def get_submitted_quiz_results(
    quiz_id: str,
    student_id: str,
    db_path: str | None = None,
) -> QuizSubmitResponse:
    """Return saved answers, correct answers, and explanations for a submitted quiz."""
    with get_connection(db_path) as conn:
        quiz_row = conn.execute("SELECT * FROM quizzes WHERE id = ?", (quiz_id,)).fetchone()
        if not quiz_row:
            raise HTTPException(status_code=404, detail="Quiz not found.")
        if quiz_row["student_id"] != student_id:
            raise HTTPException(status_code=403, detail="Quiz does not belong to this student.")
        if int(quiz_row["submitted"]) != 1:
            raise HTTPException(
                status_code=400,
                detail="Solutions are only available after submitting the quiz.",
            )

        attempt_row = conn.execute(
            "SELECT * FROM quiz_attempts WHERE quiz_id = ? AND student_id = ?",
            (quiz_id, student_id),
        ).fetchone()
        if not attempt_row:
            raise HTTPException(status_code=404, detail="Quiz attempt record not found.")

        rows = conn.execute(
            """
            SELECT qq.id AS question_id, qq.question_index, qq.question_text,
                   qq.options_json, qq.correct_index, qq.explanation, qq.subtopic,
                   qa.selected_index, qa.is_correct
            FROM quiz_questions qq
            JOIN quiz_answers qa ON qa.question_id = qq.id
            WHERE qq.quiz_id = ? AND qa.attempt_id = ?
            ORDER BY qq.question_index ASC
            """,
            (quiz_id, attempt_row["id"]),
        ).fetchall()

    results = [
        EvaluatedQuestionResult(
            question_id=r["question_id"],
            question_index=int(r["question_index"]),
            question_text=r["question_text"],
            options=json.loads(r["options_json"]),
            subtopic=r["subtopic"],
            selected_index=int(r["selected_index"]),
            correct_index=int(r["correct_index"]),
            is_correct=bool(r["is_correct"]),
            explanation=r["explanation"],
        )
        for r in rows
    ]

    return QuizSubmitResponse(
        attempt_id=attempt_row["id"],
        quiz_id=quiz_id,
        student_id=student_id,
        subject=attempt_row["subject"],
        topic=attempt_row["topic"],
        difficulty=attempt_row["difficulty"],
        score=int(attempt_row["score"]),
        total_questions=int(attempt_row["total_questions"]),
        percentage=float(attempt_row["percentage"]),
        mode=attempt_row["mode"],
        completed_at=attempt_row["completed_at"],
        results=results,
    )
