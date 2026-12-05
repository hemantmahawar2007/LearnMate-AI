"""Student profile and dashboard routes."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from backend.models.schemas import StudentCreate, StudentProfile
from backend.services.gemini_service import DEMO_UNAVAILABLE_NOTICE, is_ai_configured
from backend.services.recommendation_service import get_learning_path
from backend.services.student_service import (
    create_student,
    get_student,
    list_students,
    update_student,
)
from backend.services.weakness_service import analyze_student_performance

router = APIRouter(prefix="/api/students", tags=["students"])


@router.post("", response_model=StudentProfile, status_code=201)
def create_student_profile(payload: StudentCreate) -> StudentProfile:
    return create_student(payload)


@router.get("", response_model=list[StudentProfile])
def get_all_students() -> list[StudentProfile]:
    return list_students()


@router.get("/{student_id}", response_model=StudentProfile)
def get_student_profile(student_id: str) -> StudentProfile:
    student = get_student(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found.")
    return student


@router.put("/{student_id}", response_model=StudentProfile)
def update_student_profile(student_id: str, payload: StudentCreate) -> StudentProfile:
    student = update_student(student_id, payload)
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found.")
    return student


@router.get("/{student_id}/dashboard")
def get_student_dashboard(student_id: str) -> dict:
    student = get_student(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found.")

    weakness_report = analyze_student_performance(student_id)
    learning_path = get_learning_path(student)
    ai_mode = "live" if is_ai_configured() else "demo"

    return {
        "student": student,
        "weakness_report": weakness_report,
        "learning_path": learning_path,
        "ai_mode": ai_mode,
        "demo_notice": DEMO_UNAVAILABLE_NOTICE if ai_mode == "demo" else None,
    }
