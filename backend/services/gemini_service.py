"""Google Gemini API integration with strict schema validation and Demo Mode fallback."""

from __future__ import annotations

import json
import logging
from typing import Any

from google import genai
from google.genai import errors as genai_errors
from google.genai import types
from pydantic import ValidationError

from backend.config import get_settings
from backend.models.schemas import (
    GeneratedLearningPlan,
    GeneratedQuiz,
    KnowledgeLevel,
    StudentProfile,
    WeaknessReport,
)
from backend.services.demo_data import get_demo_quiz

logger = logging.getLogger(__name__)

DEMO_UNAVAILABLE_NOTICE = (
    "DEMO MODE: Live Gemini AI is unavailable (GEMINI_API_KEY not configured or fallback active). "
    "AI-generated explanations and dynamic questions are disabled; curated sample content and "
    "local deterministic evaluation are active."
)


class AIServiceError(Exception):
    """Sanitized AI service error safe to present to end users."""

    def __init__(self, message: str, status_code: int = 503, can_fallback_demo: bool = True):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.can_fallback_demo = can_fallback_demo


def is_ai_configured() -> bool:
    """Return True if a non-empty GEMINI_API_KEY is present."""
    return bool(get_settings().gemini_api_key)


def _create_client() -> tuple[genai.Client, str]:
    settings = get_settings()
    if not settings.gemini_api_key:
        raise AIServiceError("GEMINI_API_KEY is not configured.", status_code=503, can_fallback_demo=True)
    client = genai.Client(
        api_key=settings.gemini_api_key,
        http_options=types.HttpOptions(timeout=30000),
    )
    return client, settings.gemini_model


def _translate_gemini_exception(exc: Exception) -> AIServiceError:
    """Map SDK/network exceptions to clean, user-friendly messages without leaking internals."""
    text = str(exc).lower()
    if isinstance(exc, TimeoutError) or "timeout" in text or "timed out" in text or "deadline" in text:
        return AIServiceError(
            "The Gemini AI service timed out while generating your response. Please try again or switch to Demo Mode.",
            status_code=504,
        )
    if isinstance(exc, genai_errors.APIError):
        code = getattr(exc, "code", None)
        if code == 429 or "429" in text or "resource_exhausted" in text or "quota" in text or "rate" in text:
            return AIServiceError(
                "Gemini API rate limit or quota was reached. Please wait a moment and retry, or switch to Demo Mode.",
                status_code=429,
            )
        if code in (401, 403) or "api key" in text or "permission" in text or "unauthenticated" in text:
            return AIServiceError(
                "Gemini API authentication failed. Please check the server GEMINI_API_KEY configuration, or use Demo Mode.",
                status_code=502,
            )
        if code == 404 or "not_found" in text or "not found" in text:
            return AIServiceError(
                "The configured GEMINI_MODEL was not found or is unavailable for this API key. Set GEMINI_MODEL=gemini-3.5-flash-lite in .env, or use Demo Mode.",
                status_code=502,
            )
    if "429" in text or "rate limit" in text or "resource_exhausted" in text:
        return AIServiceError(
            "Gemini API rate limit reached. Please retry shortly or use Demo Mode.",
            status_code=429,
        )
    return AIServiceError(
        "Live Gemini AI is temporarily unavailable. Please retry or continue in Demo Mode.",
        status_code=503,
    )


def validate_generated_quiz_payload(raw_data: Any) -> GeneratedQuiz:
    """Strictly validate a parsed JSON quiz payload against GeneratedQuiz schema."""
    if isinstance(raw_data, str):
        raw_data = json.loads(raw_data)
    return GeneratedQuiz.model_validate(raw_data)


DIFFICULTY_RUBRICS: dict[str, str] = {
    "Easy": (
        "EASY LEVEL: Focus ONLY on basic definitions, simple direct facts, and everyday beginner examples. "
        "Avoid trick questions, multi-step puzzles, or heavy technical jargon. Suitable for absolute beginners."
    ),
    "Medium": (
        "MEDIUM LEVEL: Focus on practical application, logical reasoning, tracing short examples, and "
        "understanding how concepts work together. Require applying the concept rather than pure memorization."
    ),
    "Hard": (
        "HARD LEVEL: Focus on advanced problem-solving, subtle edge cases, multi-concept scenarios, trade-offs, "
        "and deeper debugging or analytical reasoning."
    ),
}


QUIZ_ANGLES = [
    "core concepts, everyday examples, and clear definitions",
    "short output-prediction or 'what happens next' questions on small examples",
    "spotting common beginner mistakes, why something behaves a certain way, and comparisons",
    "practical mini-scenarios and choosing the best approach for a simple task",
]


def _build_quiz_prompt(
    subject: str,
    topic: str,
    difficulty: str,
    student_level: KnowledgeLevel,
    recent_questions: list[str] | None,
    attempt_number: int,
) -> str:
    difficulty_guidance = DIFFICULTY_RUBRICS.get(difficulty, DIFFICULTY_RUBRICS["Medium"])
    angle = QUIZ_ANGLES[(max(attempt_number, 1) - 1) % len(QUIZ_ANGLES)]
    avoid_block = ""
    if recent_questions:
        listed = "\n".join(f"- {q[:160]}" for q in recent_questions[:30])
        avoid_block = (
            f"\nPreviously asked questions (NEVER repeat, copy, or slightly rephrase any of these):\n"
            f"{listed}\n"
        )

    return (
        f"Generate a diagnostic multiple-choice quiz with EXACTLY 5 brand-new unique questions.\n"
        f"Subject: {subject}\n"
        f"Topic: {topic}\n"
        f"Selected Quiz Difficulty: {difficulty}\n"
        f"Student Knowledge Level: {student_level}\n"
        f"Quiz Attempt #: {attempt_number} — Focus Angle: {angle}\n\n"
        f"Difficulty Calibration:\n{difficulty_guidance}\n"
        f"{avoid_block}\n"
        f"Strict requirements:\n"
        f"- Exactly 5 distinct questions (fresh scenarios and subtopics, no duplicates or near-duplicates).\n"
        f"- Each question must have exactly 4 distinct, clear, plausible options.\n"
        f"- Only ONE option is correct (correct_index must be 0, 1, 2, or 3).\n"
        f"- Write beginner-friendly, plain-English explanations that teach why the right answer works.\n"
        f"- Provide a specific subtopic label for each question so weaknesses can be diagnosed.\n"
        f"- Do not include option letters like 'A)' inside option strings.\n"
    )


def generate_quiz(
    subject: str,
    topic: str,
    difficulty: str,
    student_level: KnowledgeLevel,
    allow_demo_fallback: bool = False,
    recent_questions: list[str] | None = None,
    attempt_number: int = 1,
) -> tuple[GeneratedQuiz, str, str | None]:
    """Generate a validated 5-question quiz.

    Returns (GeneratedQuiz, mode ['live'|'demo'], demo_notice).
    """
    if not is_ai_configured():
        return (
            get_demo_quiz(subject, topic, difficulty, recent_questions=recent_questions),
            "demo",
            DEMO_UNAVAILABLE_NOTICE,
        )

    recent_norm = {q.strip().lower() for q in (recent_questions or [])}
    avoid_list = list(recent_questions or [])

    try:
        client, model_name = _create_client()
        quiz: GeneratedQuiz | None = None
        last_validation_err: Exception | None = None
        for attempt_idx in range(2):
            prompt = _build_quiz_prompt(
                subject=subject,
                topic=topic,
                difficulty=difficulty,
                student_level=student_level,
                recent_questions=avoid_list,
                attempt_number=attempt_number + attempt_idx,
            )
            response = client.models.generate_content(
                model=model_name,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=(
                        "You are an expert educational assessment designer. "
                        "Strictly match the requested difficulty tier (Easy, Medium, or Hard), "
                        "invent brand-new questions never seen in the exclusion list, "
                        "and return valid JSON matching the requested schema only."
                    ),
                    response_mime_type="application/json",
                    response_schema=GeneratedQuiz,
                    temperature=0.55,
                ),
            )
            raw_text = (response.text or "").strip()
            if not raw_text:
                last_validation_err = ValueError("Empty response returned by Gemini.")
                continue
            try:
                candidate = validate_generated_quiz_payload(raw_text)
            except (json.JSONDecodeError, ValidationError, ValueError) as val_err:
                logger.warning("Gemini attempt %d failed schema validation: %s", attempt_idx + 1, type(val_err).__name__)
                last_validation_err = val_err
                continue

            overlapping = [
                q.question_text
                for q in candidate.questions
                if q.question_text.strip().lower() in recent_norm
            ]
            quiz = candidate
            if not overlapping:
                break
            avoid_list = overlapping + avoid_list
            logger.info("Gemini repeated %d recent question(s); retrying for fresh set.", len(overlapping))

        if quiz is None:
            raise last_validation_err or ValueError("Quiz generation failed validation.")
        return quiz, "live", None
    except (json.JSONDecodeError, ValidationError, ValueError) as exc:
        logger.warning("Malformed Gemini quiz output rejected: %s", type(exc).__name__)
        if allow_demo_fallback:
            return (
                get_demo_quiz(subject, topic, difficulty, recent_questions=recent_questions),
                "demo",
                "DEMO MODE (Fallback): Gemini returned a malformed response and was rejected. Using local demo quiz.",
            )
        raise AIServiceError(
            "AI generated an invalid quiz format that failed validation. Please try again or use Demo Mode.",
            status_code=502,
        ) from exc
    except Exception as exc:
        logger.warning("Gemini quiz generation error: %s", type(exc).__name__)
        mapped = _translate_gemini_exception(exc)
        if allow_demo_fallback:
            return (
                get_demo_quiz(subject, topic, difficulty, recent_questions=recent_questions),
                "demo",
                f"DEMO MODE (Fallback): {mapped.message}",
            )
        raise mapped from exc


def generate_tutor_reply(
    student: StudentProfile,
    subject: str,
    topic: str,
    level: KnowledgeLevel,
    user_message: str,
    hint_first: bool,
    history: list[dict[str, str]],
    weakness_report: WeaknessReport,
    allow_demo_fallback: bool = False,
) -> tuple[str, str, str | None]:
    """Generate an adaptive tutor reply grounded in student level and quiz evidence.

    Returns (reply_text, mode ['live'|'demo'], demo_notice).
    """
    weak_topics_str = (
        ", ".join(f"{w.topic} ({w.accuracy_pct:.0f}%)" for w in weakness_report.weaknesses)
        or "None identified yet from quiz evidence"
    )
    strong_topics_str = (
        ", ".join(f"{s.topic} ({s.accuracy_pct:.0f}%)" for s in weakness_report.strengths)
        or "None verified yet"
    )

    if not is_ai_configured():
        return (
            _build_demo_tutor_reply(
                student=student,
                subject=subject,
                topic=topic,
                level=level,
                user_message=user_message,
                hint_first=hint_first,
                weak_topics_str=weak_topics_str,
            ),
            "demo",
            DEMO_UNAVAILABLE_NOTICE,
        )

    system_instruction = (
        "You are LearnMate AI, a patient, beginner-friendly, evidence-driven personal tutor.\n"
        f"Student Profile:\n"
        f"- Name: {student.name}\n"
        f"- Learning Goal: {student.learning_goal}\n"
        f"- Selected Explanation Level: {level}\n"
        f"- Observed Weak Topics (from actual quizzes): {weak_topics_str}\n"
        f"- Verified Strong Topics (from actual quizzes): {strong_topics_str}\n\n"
        "Teaching Rules:\n"
        "1. Strictly stay focused on the selected subject/topic and educational help.\n"
        f"2. Adapt depth, vocabulary, and examples to the {level} level. Use simple everyday language and avoid unnecessary technical jargon (if you must introduce a term, explain it in one plain sentence).\n"
        "3. Use clear structure: **Simple Idea**, **Real-Life Example / Step-by-Step**, and **Quick Check**.\n"
        "4. Never fabricate student quiz scores or claim mastery that isn't in the profile above.\n"
        + (
            "5. HINT-FIRST MODE IS ON: Whenever the student asks for help solving a problem or asks for a hint, "
            "give a gentle guiding hint and the first small step BEFORE revealing the full answer.\n"
            if hint_first
            else "5. Provide a clear, complete step-by-step explanation and worked example.\n"
        )
    )

    contents: list[types.Content] = []
    for item in history[-10:]:
        sdk_role = "model" if item["role"] == "assistant" else "user"
        contents.append(types.Content(role=sdk_role, parts=[types.Part.from_text(text=item["content"])]))

    contextual_prompt = f"[Subject: {subject} | Topic: {topic} | Level: {level}]\n{user_message}"
    contents.append(types.Content(role="user", parts=[types.Part.from_text(text=contextual_prompt)]))

    try:
        client, model_name = _create_client()
        response = client.models.generate_content(
            model=model_name,
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                temperature=0.5,
                max_output_tokens=1500,
            ),
        )
        reply = (response.text or "").strip()
        if not reply:
            raise ValueError("Empty tutor reply.")
        return reply, "live", None
    except Exception as exc:
        logger.warning("Gemini tutor error: %s", type(exc).__name__)
        mapped = _translate_gemini_exception(exc)
        if allow_demo_fallback:
            return (
                _build_demo_tutor_reply(
                    student=student,
                    subject=subject,
                    topic=topic,
                    level=level,
                    user_message=user_message,
                    hint_first=hint_first,
                    weak_topics_str=weak_topics_str,
                ),
                "demo",
                f"DEMO MODE (Fallback): {mapped.message}",
            )
        raise mapped from exc


def _build_demo_tutor_reply(
    student: StudentProfile,
    subject: str,
    topic: str,
    level: KnowledgeLevel,
    user_message: str,
    hint_first: bool,
    weak_topics_str: str,
) -> str:
    lower_msg = user_message.lower()
    if "hint" in lower_msg:
        guidance = (
            f"**Gentle Hint First**\n"
            f"- Ask yourself: What is the main input and expected output in **{topic}**?\n"
            f"- Try testing one tiny example (2 or 3 items) before jumping to the full rule.\n"
            f"- Share your first thought and we will check it together!"
        )
    elif "example" in lower_msg or "real-life" in lower_msg:
        guidance = (
            f"**Real-Life Way to Picture {topic}**\n"
            f"- Imagine **{topic}** like a labeled organizer or step-by-step recipe: every part has one clear job.\n"
            f"- Trace one everyday example first before memorizing formal names."
        )
    elif "full" in lower_msg or "solution" in lower_msg:
        guidance = (
            f"**Full Step-by-Step Solution Guide ({level} Level)**\n"
            f"1. **Goal**: Write down what the problem gives you and what answer it asks for in **{topic}**.\n"
            f"2. **Worked Steps**: Apply the core rule one line at a time using a small example.\n"
            f"3. **Final Check**: Plug your answer back in to verify it makes sense."
        )
    elif "step" in lower_msg:
        guidance = (
            f"**Step-by-Step Guide ({level} Level)**\n"
            f"1. **Step 1 — Plain Idea**: State what {topic} is used for in one simple sentence.\n"
            f"2. **Step 2 — Tiny Walkthrough**: Trace one small example from start to finish.\n"
            f"3. **Step 3 — Quick Practice**: Try an Easy 5-question quiz on {topic} to see what clicked."
        )
    elif hint_first:
        guidance = (
            f"**Hint-First Study Guide ({level} Level)**\n"
            f"- Before seeing a full answer, look for the core pattern in **{topic}** and try solving one tiny part on your own.\n"
            f"- Once you have a guess, test it with a short 5-question quiz or turn off Hint-First for a full walkthrough."
        )
    else:
        guidance = (
            f"**Simple Explanation ({level} Level)**\n"
            f"- Focus on the core idea of **{topic}** in {subject} using everyday words first.\n"
            f"- Walk through one small example, then check your understanding with a short quiz."
        )

    return (
        f"[DEMO MODE — Offline Study Guide]\n\n"
        f"Live Gemini AI is currently unavailable because `GEMINI_API_KEY` is not set. "
        f"This is a clearly labeled offline study guide, not a live AI answer.\n\n"
        f"**Your Context**\n"
        f"- Subject & Topic: {subject} -> {topic} ({level})\n"
        f"- Recorded Weak Topics: {weak_topics_str}\n\n"
        f"{guidance}"
    )


def generate_learning_plan_with_ai(
    student: StudentProfile,
    report: WeaknessReport,
) -> tuple[GeneratedLearningPlan | None, str, str | None]:
    """Optionally enrich recommendations using Gemini structured JSON.

    Returns (GeneratedLearningPlan | None, mode, demo_notice).
    """
    if not is_ai_configured():
        return None, "demo", DEMO_UNAVAILABLE_NOTICE

    evidence_lines = []
    for t in report.all_topics:
        evidence_lines.append(
            f"- {t.subject} / {t.topic}: {t.correct_count}/{t.questions_answered} correct "
            f"({t.accuracy_pct:.1f}%), status={t.status}, trend={t.trend}, "
            f"weak_subtopics={', '.join(t.weak_subtopics) or 'none'}"
        )
    evidence_block = "\n".join(evidence_lines) if evidence_lines else "No quiz attempts recorded yet."

    prompt = (
        f"Create a focused, realistic learning path for {student.name}.\n"
        f"Learning Goal: {student.learning_goal}\n"
        f"Knowledge Level: {student.knowledge_level}\n"
        f"Preferred Subject: {student.preferred_subject}\n"
        f"Available Daily Study Time: {student.daily_study_minutes} minutes\n\n"
        f"Actual Recorded Quiz Evidence:\n{evidence_block}\n\n"
        f"Instructions:\n"
        f"- Base every recommendation strictly on the recorded quiz evidence above (never invent scores).\n"
        f"- Prioritize topics with status 'weakness', then 'developing', then 'insufficient_data' or 'promising'.\n"
        f"- If no quiz attempts exist yet, recommend starting with a diagnostic quiz on their preferred subject.\n"
        f"- Keep estimated_minutes realistic for a {student.daily_study_minutes}-minute daily budget.\n"
        f"- Generate 3 to 4 actionable recommendations."
    )

    try:
        client, model_name = _create_client()
        response = client.models.generate_content(
            model=model_name,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction="You are an evidence-based adaptive curriculum planner. Output strict JSON only.",
                response_mime_type="application/json",
                response_schema=GeneratedLearningPlan,
                temperature=0.3,
            ),
        )
        raw_text = (response.text or "").strip()
        if not raw_text:
            raise ValueError("Empty plan from Gemini.")
        plan = GeneratedLearningPlan.model_validate(json.loads(raw_text))
        return plan, "live", None
    except Exception as exc:
        logger.warning("Falling back to deterministic recommendations after Gemini error: %s", type(exc).__name__)
        return (
            None,
            "deterministic",
            "Live AI enrichment was unavailable; recommendations below are computed deterministically from your saved quiz evidence.",
        )
