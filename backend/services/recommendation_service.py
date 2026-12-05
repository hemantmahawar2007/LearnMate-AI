"""Personalized learning path generation and task completion tracking."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from backend.database.db import get_connection
from backend.models.schemas import (
    LearningPathResponse,
    RecommendationItem,
    StudentProfile,
    WeaknessReport,
)
from backend.services.gemini_service import (
    DEMO_UNAVAILABLE_NOTICE,
    generate_learning_plan_with_ai,
    is_ai_configured,
)
from backend.services.weakness_service import analyze_student_performance


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _row_to_item(row) -> RecommendationItem:
    return RecommendationItem(
        id=row["id"],
        student_id=row["student_id"],
        subject=row["subject"],
        topic=row["topic"],
        title=row["title"],
        rationale=row["rationale"],
        action_type=row["action_type"],
        priority=row["priority"],
        estimated_minutes=row["estimated_minutes"],
        practice_prompt=row["practice_prompt"],
        completed=bool(row["completed"]),
        completed_at=row["completed_at"],
        source_mode=row["source_mode"],
        created_at=row["created_at"],
    )


def _build_deterministic_candidates(
    student: StudentProfile,
    report: WeaknessReport,
) -> tuple[str, list[dict]]:
    """Build concrete, evidence-grounded recommendations without fabricating any stats."""
    budget = min(max(student.daily_study_minutes, 15), 60)

    if report.total_attempts == 0:
        summary = (
            f"Welcome, {student.name}. You have not completed a diagnostic quiz yet. "
            f"Start with a baseline 5-question quiz in {student.preferred_subject} so LearnMate AI can measure your current strengths and gaps."
        )
        items = [
            {
                "subject": student.preferred_subject,
                "topic": "Core Fundamentals",
                "title": f"Take Baseline Diagnostic Quiz in {student.preferred_subject}",
                "rationale": "No quiz evidence exists yet. A 5-question diagnostic establishes your true starting baseline.",
                "action_type": "quiz",
                "priority": "High",
                "estimated_minutes": min(15, budget),
                "practice_prompt": f"Complete a 5-question {student.knowledge_level} diagnostic quiz on {student.preferred_subject} fundamentals.",
            },
            {
                "subject": student.preferred_subject,
                "topic": "Core Fundamentals",
                "title": f"Explore Key Concepts with AI Tutor ({student.knowledge_level})",
                "rationale": f"Align your {student.daily_study_minutes}-minute daily goal ({student.learning_goal}) with guided concept explanations.",
                "action_type": "tutor",
                "priority": "Medium",
                "estimated_minutes": min(20, budget),
                "practice_prompt": f"Ask the Adaptive Tutor to explain the most important foundational concept in {student.preferred_subject} with an example.",
            },
        ]
        return summary, items

    candidates: list[dict] = []

    for w in report.weaknesses[:2]:
        sub_focus = ", ".join(w.weak_subtopics[:2]) if w.weak_subtopics else w.topic
        candidates.append(
            {
                "subject": w.subject,
                "topic": w.topic,
                "title": f"Fix Knowledge Gap: {w.topic} ({w.accuracy_pct:.0f}% accuracy)",
                "rationale": (
                    f"You scored {w.correct_count}/{w.questions_answered} ({w.accuracy_pct:.0f}%) across "
                    f"{w.attempts_count} attempt(s). Missed subtopics: {sub_focus}."
                ),
                "action_type": "tutor",
                "priority": "High",
                "estimated_minutes": min(20, budget),
                "practice_prompt": f"Explain {sub_focus} in {w.subject} step-by-step with a worked example and check my understanding.",
            }
        )
        candidates.append(
            {
                "subject": w.subject,
                "topic": w.topic,
                "title": f"Targeted Re-Quiz: {w.topic}",
                "rationale": (
                    f"After reviewing {sub_focus}, verify improvement on {w.topic} with a fresh 5-question practice quiz."
                ),
                "action_type": "quiz",
                "priority": "High",
                "estimated_minutes": min(15, budget),
                "practice_prompt": f"Take a 5-question diagnostic quiz on {w.topic} to raise accuracy above 80%.",
            }
        )

    for d in report.developing[:2]:
        sub_focus = ", ".join(d.weak_subtopics[:2]) if d.weak_subtopics else d.topic
        candidates.append(
            {
                "subject": d.subject,
                "topic": d.topic,
                "title": f"Strengthen Developing Topic: {d.topic} ({d.accuracy_pct:.0f}%)",
                "rationale": (
                    f"Scored {d.correct_count}/{d.questions_answered} ({d.accuracy_pct:.0f}%). "
                    f"Focus revision on {sub_focus} to reach mastery (>=80%)."
                ),
                "action_type": "revision",
                "priority": "Medium",
                "estimated_minutes": min(20, budget),
                "practice_prompt": f"Review incorrect answers in {d.topic} ({sub_focus}) and solve 2 guided problems in Tutor.",
            }
        )

    for ins in report.insufficient_data[:2]:
        candidates.append(
            {
                "subject": ins.subject,
                "topic": ins.topic,
                "title": f"Confirm Evidence on {ins.topic}",
                "rationale": ins.evidence_note,
                "action_type": "quiz",
                "priority": "Medium",
                "estimated_minutes": min(15, budget),
                "practice_prompt": f"Complete another 5-question quiz on {ins.topic} to gather sufficient mastery evidence.",
            }
        )

    if not candidates and report.strengths:
        top = report.strengths[0]
        candidates.append(
            {
                "subject": top.subject,
                "topic": top.topic,
                "title": f"Advance Difficulty in {top.topic}",
                "rationale": f"Verified strength ({top.accuracy_pct:.0f}% across {top.questions_answered} questions). Challenge yourself at Hard difficulty.",
                "action_type": "quiz",
                "priority": "Low",
                "estimated_minutes": min(15, budget),
                "practice_prompt": f"Take a Hard diagnostic quiz in {top.subject} ({top.topic}) or explore a new topic.",
            }
        )

    summary_parts = [f"Based on {report.total_attempts} completed quiz(zes) ({report.average_score_pct:.1f}% avg):"]
    if report.weaknesses:
        summary_parts.append(
            f"Priority focus on {', '.join(w.topic for w in report.weaknesses[:2])}."
        )
    elif report.developing:
        summary_parts.append(
            f"Consolidate developing topics ({', '.join(d.topic for d in report.developing[:2])})."
        )
    else:
        summary_parts.append("Gather additional quiz evidence across topics or advance to Hard difficulty.")

    return " ".join(summary_parts), candidates[:4]


def refresh_recommendations(
    student: StudentProfile,
    use_ai: bool = True,
    db_path: str | None = None,
) -> LearningPathResponse:
    """Ensure saved recommendations reflect the student's latest actual quiz evidence."""
    report = analyze_student_performance(student.id, db_path=db_path)

    ai_plan = None
    mode = "deterministic"
    demo_notice: str | None = None

    if use_ai and report.total_attempts > 0:
        ai_plan, mode, demo_notice = generate_learning_plan_with_ai(student, report)
        if mode == "demo" and not demo_notice:
            demo_notice = DEMO_UNAVAILABLE_NOTICE

    if ai_plan is not None:
        revision_summary = ai_plan.summary
        new_items = [item.model_dump() for item in ai_plan.recommendations]
        source_mode = "live"
    else:
        revision_summary, new_items = _build_deterministic_candidates(student, report)
        source_mode = "demo" if not is_ai_configured() else "deterministic"
        if not is_ai_configured():
            mode = "demo"
            demo_notice = DEMO_UNAVAILABLE_NOTICE

    now = _now_iso()
    with get_connection(db_path) as conn:
        # Remove only uncompleted stale recommendations so completed progress stays preserved
        conn.execute(
            "DELETE FROM recommendations WHERE student_id = ? AND completed = 0",
            (student.id,),
        )

        existing_completed = conn.execute(
            "SELECT subject, topic, action_type FROM recommendations WHERE student_id = ? AND completed = 1",
            (student.id,),
        ).fetchall()
        completed_keys = {(r["subject"], r["topic"], r["action_type"]) for r in existing_completed}

        for item in new_items:
            key = (item["subject"], item["topic"], item["action_type"])
            # Always insert if not already completed today for exact same item
            if key in completed_keys and report.total_attempts == 0:
                continue
            conn.execute(
                """
                INSERT INTO recommendations (
                    id, student_id, subject, topic, title, rationale,
                    action_type, priority, estimated_minutes, practice_prompt,
                    completed, completed_at, source_mode, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, ?, ?)
                """,
                (
                    str(uuid.uuid4()),
                    student.id,
                    item["subject"],
                    item["topic"],
                    item["title"],
                    item["rationale"],
                    item["action_type"],
                    item["priority"],
                    int(item["estimated_minutes"]),
                    item["practice_prompt"],
                    source_mode,
                    now,
                ),
            )

        conn.execute(
            """
            INSERT INTO learning_plan_summaries (student_id, summary, mode, updated_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(student_id) DO UPDATE SET
                summary = excluded.summary,
                mode = excluded.mode,
                updated_at = excluded.updated_at
            """,
            (student.id, revision_summary, source_mode, now),
        )

        rows = conn.execute(
            """
            SELECT * FROM recommendations
            WHERE student_id = ?
            ORDER BY completed ASC,
                     CASE priority WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END,
                     created_at DESC
            """,
            (student.id,),
        ).fetchall()

    items = [_row_to_item(r) for r in rows]
    total_count = len(items)
    completed_count = sum(1 for r in items if r.completed)
    completion_pct = round((completed_count / total_count) * 100.0, 1) if total_count > 0 else 0.0
    next_action = next((r for r in items if not r.completed), None)

    return LearningPathResponse(
        student_id=student.id,
        next_recommended_action=next_action,
        revision_summary=revision_summary,
        recommendations=items,
        completed_count=completed_count,
        total_count=total_count,
        completion_pct=completion_pct,
        mode=mode if mode in ("live", "demo", "deterministic") else "deterministic",
        demo_notice=demo_notice,
    )


def get_learning_path(student: StudentProfile, db_path: str | None = None) -> LearningPathResponse:
    """Return existing saved recommendations, or generate them if none exist yet."""
    report = analyze_student_performance(student.id, db_path=db_path)
    with get_connection(db_path) as conn:
        rows = conn.execute(
            """
            SELECT * FROM recommendations
            WHERE student_id = ?
            ORDER BY completed ASC,
                     CASE priority WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END,
                     created_at DESC
            """,
            (student.id,),
        ).fetchall()

        summary_row = conn.execute(
            "SELECT summary, mode FROM learning_plan_summaries WHERE student_id = ?",
            (student.id,),
        ).fetchone()

    if not rows:
        return refresh_recommendations(student, use_ai=False, db_path=db_path)

    items = [_row_to_item(r) for r in rows]
    total_count = len(items)
    completed_count = sum(1 for r in items if r.completed)
    completion_pct = round((completed_count / total_count) * 100.0, 1) if total_count > 0 else 0.0
    next_action = next((r for r in items if not r.completed), None)
    has_live = any(i.source_mode == "live" for i in items)
    if summary_row and has_live:
        summary = summary_row["summary"]
    else:
        summary, _ = _build_deterministic_candidates(student, report)
    mode = "live" if has_live else ("demo" if not is_ai_configured() else "deterministic")
    demo_notice = DEMO_UNAVAILABLE_NOTICE if mode == "demo" else None

    return LearningPathResponse(
        student_id=student.id,
        next_recommended_action=next_action,
        revision_summary=summary,
        recommendations=items,
        completed_count=completed_count,
        total_count=total_count,
        completion_pct=completion_pct,
        mode=mode,
        demo_notice=demo_notice,
    )


def update_recommendation_status(
    recommendation_id: str,
    student_id: str,
    completed: bool,
    db_path: str | None = None,
) -> RecommendationItem | None:
    """Mark a recommendation complete or incomplete and record completion task history."""
    now = _now_iso() if completed else None
    with get_connection(db_path) as conn:
        row = conn.execute(
            "SELECT * FROM recommendations WHERE id = ? AND student_id = ?",
            (recommendation_id, student_id),
        ).fetchone()
        if not row:
            return None

        conn.execute(
            "UPDATE recommendations SET completed = ?, completed_at = ? WHERE id = ?",
            (1 if completed else 0, now, recommendation_id),
        )
        if completed:
            conn.execute(
                """
                INSERT INTO completed_tasks (id, student_id, recommendation_id, completed_at)
                VALUES (?, ?, ?, ?)
                """,
                (str(uuid.uuid4()), student_id, recommendation_id, now),
            )
        else:
            conn.execute(
                "DELETE FROM completed_tasks WHERE recommendation_id = ? AND student_id = ?",
                (recommendation_id, student_id),
            )

        updated = conn.execute(
            "SELECT * FROM recommendations WHERE id = ?", (recommendation_id,)
        ).fetchone()
    return _row_to_item(updated)
