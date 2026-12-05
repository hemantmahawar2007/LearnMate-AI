"""Adaptive AI Tutor routes."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from backend.models.schemas import TutorChatRequest, TutorChatResponse, TutorMessageRecord
from backend.services.student_service import get_student
from backend.services.tutor_service import (
    clear_tutor_history,
    get_tutor_history,
    handle_tutor_chat,
)

router = APIRouter(tags=["tutor"])


@router.get("/api/students/{student_id}/tutor/history", response_model=list[TutorMessageRecord])
def fetch_tutor_history(student_id: str) -> list[TutorMessageRecord]:
    student = get_student(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found.")
    return get_tutor_history(student_id)


@router.delete("/api/students/{student_id}/tutor/history", status_code=204)
def delete_tutor_history(student_id: str) -> None:
    student = get_student(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found.")
    clear_tutor_history(student_id)


@router.post("/api/tutor/chat", response_model=TutorChatResponse)
def post_tutor_chat(payload: TutorChatRequest) -> TutorChatResponse:
    student = get_student(payload.student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found.")
    return handle_tutor_chat(student=student, payload=payload)
