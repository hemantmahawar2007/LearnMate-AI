"""Pydantic models for API validation, sanitization, and Gemini structured output."""

from __future__ import annotations

import re
from typing import Literal
from pydantic import BaseModel, Field, field_validator, model_validator

KnowledgeLevel = Literal["Beginner", "Intermediate", "Advanced"]
DifficultyLevel = Literal["Easy", "Medium", "Hard"]
ActionType = Literal["quiz", "tutor", "revision"]
PriorityLevel = Literal["High", "Medium", "Low"]


def sanitize_text(value: str) -> str:
    """Strip control characters and normalize excessive whitespace."""
    cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", value)
    return cleaned.strip()


# ---------------------------------------------------------------------------
# Student Profile Models
# ---------------------------------------------------------------------------

class StudentCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    learning_goal: str = Field(..., min_length=5, max_length=300)
    knowledge_level: KnowledgeLevel
    preferred_subject: str = Field(..., min_length=2, max_length=80)
    daily_study_minutes: int = Field(..., ge=10, le=480)

    @field_validator("name", "learning_goal", "preferred_subject")
    @classmethod
    def _clean_text(cls, v: str) -> str:
        cleaned = sanitize_text(v)
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned


class StudentProfile(BaseModel):
    id: str
    name: str
    learning_goal: str
    knowledge_level: KnowledgeLevel
    preferred_subject: str
    daily_study_minutes: int
    created_at: str
    updated_at: str


# ---------------------------------------------------------------------------
# Gemini Structured Output Schemas (Validated before persistence)
# ---------------------------------------------------------------------------

class GeneratedQuestion(BaseModel):
    question_text: str = Field(..., min_length=10, max_length=1000)
    options: list[str] = Field(..., min_length=4, max_length=4)
    correct_index: int = Field(..., ge=0, le=3)
    explanation: str = Field(..., min_length=10, max_length=1500)
    subtopic: str = Field(..., min_length=2, max_length=120)

    @field_validator("question_text", "explanation", "subtopic")
    @classmethod
    def _clean_fields(cls, v: str) -> str:
        cleaned = sanitize_text(v)
        if not cleaned:
            raise ValueError("Generated field cannot be empty.")
        return cleaned

    @field_validator("options")
    @classmethod
    def _validate_options(cls, opts: list[str]) -> list[str]:
        if len(opts) != 4:
            raise ValueError("Each question must have exactly 4 options.")
        cleaned = [sanitize_text(o) for o in opts]
        if any(not o for o in cleaned):
            raise ValueError("Options cannot be empty.")
        if len({o.lower() for o in cleaned}) != 4:
            raise ValueError("All 4 options must be distinct.")
        return cleaned


class GeneratedQuiz(BaseModel):
    questions: list[GeneratedQuestion] = Field(..., min_length=5, max_length=5)

    @model_validator(mode="after")
    def _check_exact_count_and_uniqueness(self) -> "GeneratedQuiz":
        if len(self.questions) != 5:
            raise ValueError("Quiz must contain exactly 5 questions.")
        normalized = {q.question_text.strip().lower() for q in self.questions}
        if len(normalized) != 5:
            raise ValueError("All 5 questions in a quiz must be distinct.")
        return self


class GeneratedRecommendationItem(BaseModel):
    subject: str = Field(..., min_length=2, max_length=80)
    topic: str = Field(..., min_length=2, max_length=120)
    title: str = Field(..., min_length=5, max_length=160)
    rationale: str = Field(..., min_length=10, max_length=400)
    action_type: ActionType
    priority: PriorityLevel
    estimated_minutes: int = Field(..., ge=5, le=180)
    practice_prompt: str = Field(..., min_length=5, max_length=300)


class GeneratedLearningPlan(BaseModel):
    summary: str = Field(..., min_length=10, max_length=500)
    recommendations: list[GeneratedRecommendationItem] = Field(..., min_length=1, max_length=5)


# ---------------------------------------------------------------------------
# Quiz API Request / Response Models
# ---------------------------------------------------------------------------

class QuizGenerateRequest(BaseModel):
    student_id: str = Field(..., min_length=8, max_length=64)
    subject: str = Field(..., min_length=2, max_length=80)
    topic: str = Field(..., min_length=2, max_length=120)
    difficulty: DifficultyLevel
    allow_demo_fallback: bool = True

    @field_validator("subject", "topic")
    @classmethod
    def _clean_subject_topic(cls, v: str) -> str:
        cleaned = sanitize_text(v)
        if len(cleaned) < 2:
            raise ValueError("Must be at least 2 characters.")
        return cleaned


class PublicQuizQuestion(BaseModel):
    """Question payload sent to frontend — intentionally omits correct_index and explanation."""

    id: str
    question_index: int
    question_text: str
    options: list[str]
    subtopic: str


class QuizGenerateResponse(BaseModel):
    quiz_id: str
    student_id: str
    subject: str
    topic: str
    difficulty: DifficultyLevel
    mode: Literal["live", "demo"]
    demo_notice: str | None = None
    questions: list[PublicQuizQuestion]


class QuizAnswerSubmission(BaseModel):
    question_id: str = Field(..., min_length=8, max_length=64)
    selected_index: int = Field(..., ge=0, le=3)


class QuizSubmitRequest(BaseModel):
    student_id: str = Field(..., min_length=8, max_length=64)
    answers: list[QuizAnswerSubmission] = Field(..., min_length=5, max_length=5)


class EvaluatedQuestionResult(BaseModel):
    question_id: str
    question_index: int
    question_text: str
    options: list[str]
    subtopic: str
    selected_index: int
    correct_index: int
    is_correct: bool
    explanation: str


class QuizSubmitResponse(BaseModel):
    attempt_id: str
    quiz_id: str
    student_id: str
    subject: str
    topic: str
    difficulty: DifficultyLevel
    score: int
    total_questions: int
    percentage: float
    mode: Literal["live", "demo"]
    completed_at: str
    results: list[EvaluatedQuestionResult]


# ---------------------------------------------------------------------------
# Weakness Detection & Analytics Models
# ---------------------------------------------------------------------------

TopicStatus = Literal["weakness", "developing", "promising", "strength", "insufficient_data"]
TopicTrend = Literal["improving", "declining", "steady", "single_attempt"]


class TopicPerformance(BaseModel):
    subject: str
    topic: str
    attempts_count: int
    questions_answered: int
    correct_count: int
    accuracy_pct: float
    status: TopicStatus
    status_label: str
    evidence_note: str
    trend: TopicTrend
    weak_subtopics: list[str]
    struggle_summary: str = ""
    revision_focus: str = ""
    recommended_action: str = ""
    recommended_action_type: ActionType = "tutor"


class QuizAttemptSummary(BaseModel):
    attempt_id: str
    quiz_id: str
    subject: str
    topic: str
    difficulty: DifficultyLevel
    score: int
    total_questions: int
    percentage: float
    mode: Literal["live", "demo"]
    completed_at: str


class WeaknessReport(BaseModel):
    student_id: str
    total_attempts: int
    total_questions_answered: int
    average_score_pct: float | None
    strengths: list[TopicPerformance]
    weaknesses: list[TopicPerformance]
    developing: list[TopicPerformance]
    insufficient_data: list[TopicPerformance]
    all_topics: list[TopicPerformance]
    recent_attempts: list[QuizAttemptSummary]
    data_sufficiency_note: str


# ---------------------------------------------------------------------------
# Recommendations / Learning Path Models
# ---------------------------------------------------------------------------

class RecommendationItem(BaseModel):
    id: str
    student_id: str
    subject: str
    topic: str
    title: str
    rationale: str
    action_type: ActionType
    priority: PriorityLevel
    estimated_minutes: int
    practice_prompt: str
    completed: bool
    completed_at: str | None
    source_mode: Literal["live", "demo", "deterministic"]
    created_at: str


class RecommendationUpdateRequest(BaseModel):
    completed: bool


class LearningPathResponse(BaseModel):
    student_id: str
    next_recommended_action: RecommendationItem | None
    revision_summary: str
    recommendations: list[RecommendationItem]
    completed_count: int
    total_count: int
    completion_pct: float
    mode: Literal["live", "demo", "deterministic"]
    demo_notice: str | None = None


# ---------------------------------------------------------------------------
# Adaptive AI Tutor Models
# ---------------------------------------------------------------------------

class TutorChatRequest(BaseModel):
    student_id: str = Field(..., min_length=8, max_length=64)
    subject: str = Field(..., min_length=2, max_length=80)
    topic: str = Field(..., min_length=2, max_length=120)
    level: KnowledgeLevel
    message: str = Field(..., min_length=1, max_length=1500)
    hint_first: bool = True
    allow_demo_fallback: bool = True

    @field_validator("subject", "topic", "message")
    @classmethod
    def _clean_tutor_fields(cls, v: str) -> str:
        cleaned = sanitize_text(v)
        if not cleaned:
            raise ValueError("Input cannot be empty or whitespace.")
        return cleaned


class TutorMessageRecord(BaseModel):
    id: str
    role: Literal["user", "assistant"]
    content: str
    subject: str
    topic: str
    level: KnowledgeLevel
    mode: Literal["live", "demo"]
    created_at: str


class TutorChatResponse(BaseModel):
    user_message: TutorMessageRecord
    assistant_message: TutorMessageRecord
    mode: Literal["live", "demo"]
    demo_notice: str | None = None
