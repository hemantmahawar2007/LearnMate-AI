"""Diagnostic quiz generation and deterministic evaluation routes."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query

from backend.models.schemas import (
    QuizGenerateRequest,
    QuizGenerateResponse,
    QuizSubmitRequest,
    QuizSubmitResponse,
)
from backend.services.quiz_service import (
    create_diagnostic_quiz,
    evaluate_quiz_submission,
    get_submitted_quiz_results,
)
from backend.services.student_service import get_student

router = APIRouter(prefix="/api/quiz", tags=["quiz"])


@router.post("/generate", response_model=QuizGenerateResponse)
def generate_diagnostic_quiz(payload: QuizGenerateRequest) -> QuizGenerateResponse:
    student = get_student(payload.student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found.")
    return create_diagnostic_quiz(student=student, payload=payload)


@router.post("/{quiz_id}/submit", response_model=QuizSubmitResponse)
def submit_diagnostic_quiz(quiz_id: str, payload: QuizSubmitRequest) -> QuizSubmitResponse:
    student = get_student(payload.student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found.")
    return evaluate_quiz_submission(quiz_id=quiz_id, payload=payload, student=student)


@router.get("/{quiz_id}/results", response_model=QuizSubmitResponse)
def fetch_submitted_quiz_results(
    quiz_id: str,
    student_id: str = Query(..., min_length=8, max_length=64),
) -> QuizSubmitResponse:
    student = get_student(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found.")
    return get_submitted_quiz_results(quiz_id=quiz_id, student_id=student_id)
