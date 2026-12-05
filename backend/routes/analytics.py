"""Weakness analysis and personalized learning path routes."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from backend.models.schemas import (
    LearningPathResponse,
    RecommendationItem,
    RecommendationUpdateRequest,
    WeaknessReport,
)
from backend.services.recommendation_service import (
    get_learning_path,
    refresh_recommendations,
    update_recommendation_status,
)
from backend.services.student_service import get_student
from backend.services.weakness_service import analyze_student_performance

router = APIRouter(prefix="/api/students", tags=["analytics"])


@router.get("/{student_id}/weakness-report", response_model=WeaknessReport)
def get_weakness_report(student_id: str) -> WeaknessReport:
    student = get_student(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found.")
    return analyze_student_performance(student_id)


@router.get("/{student_id}/learning-path", response_model=LearningPathResponse)
def fetch_learning_path(student_id: str) -> LearningPathResponse:
    student = get_student(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found.")
    return get_learning_path(student)


@router.post("/{student_id}/learning-path/refresh", response_model=LearningPathResponse)
def regenerate_learning_path(student_id: str) -> LearningPathResponse:
    student = get_student(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found.")
    return refresh_recommendations(student, use_ai=True)


@router.patch(
    "/{student_id}/recommendations/{recommendation_id}",
    response_model=RecommendationItem,
)
def toggle_recommendation(
    student_id: str,
    recommendation_id: str,
    payload: RecommendationUpdateRequest,
) -> RecommendationItem:
    student = get_student(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found.")
    updated = update_recommendation_status(
        recommendation_id=recommendation_id,
        student_id=student_id,
        completed=payload.completed,
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Recommendation not found.")
    return updated
