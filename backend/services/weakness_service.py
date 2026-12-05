"""Evidence-based weakness detection and performance analytics service."""

from __future__ import annotations

from collections import defaultdict

from backend.database.db import get_connection
from backend.models.schemas import (
    QuizAttemptSummary,
    TopicPerformance,
    TopicStatus,
    TopicTrend,
    WeaknessReport,
)

MIN_QUESTIONS_FOR_DIAGNOSIS = 5
MIN_QUESTIONS_FOR_MASTERY = 10


def _build_beginner_guidance(
    topic: str,
    status: TopicStatus,
    questions_answered: int,
    correct_count: int,
    accuracy_pct: float,
    weak_subtopics: list[str],
) -> tuple[str, str, str, str]:
    """Build plain-language struggle summary, revision focus, and next action from real evidence."""
    missed_text = ", ".join(weak_subtopics[:3]) if weak_subtopics else topic

    if status == "insufficient_data":
        return (
            f"You have answered {questions_answered} question(s) on {topic} so far, which is not enough yet to pinpoint a weakness.",
            f"Complete at least {MIN_QUESTIONS_FOR_DIAGNOSIS} questions on {topic} to build a reliable picture.",
            f"Take a 5-question Easy quiz on {topic}",
            "quiz",
        )

    if status == "weakness":
        return (
            f"You got {correct_count} out of {questions_answered} ({accuracy_pct:.0f}%) right. Most mistakes were in: {missed_text}.",
            f"Revise the basics of {missed_text} using simple definitions and 1–2 worked examples before re-testing.",
            f"Ask the AI Tutor to explain {missed_text} simply",
            "tutor",
        )

    if status == "developing":
        return (
            f"You got {correct_count} out of {questions_answered} ({accuracy_pct:.0f}%) right, with some gaps in: {missed_text}.",
            f"Review the explanations for the questions you missed in {missed_text} and practice a few step-by-step examples.",
            f"Practice {topic} again with a 5-question quiz",
            "quiz",
        )

    if status == "promising":
        return (
            f"Strong start ({correct_count}/{questions_answered} = {accuracy_pct:.0f}%), but this is from only 1 quiz so far.",
            f"Keep {topic} fresh by testing yourself once more before marking it fully mastered.",
            f"Take 1 more quiz on {topic} to confirm mastery",
            "quiz",
        )

    return (
        f"You answered {correct_count} out of {questions_answered} ({accuracy_pct:.0f}%) accurately across multiple quizzes.",
        f"You have a solid grasp of {topic}. Try Hard difficulty or move to a weaker topic next.",
        f"Challenge yourself with a Hard quiz on {topic}",
        "quiz",
    )


def _classify_topic(questions_answered: int, accuracy_pct: float) -> tuple[TopicStatus, str, str]:
    """Strictly separate insufficient data from poor performance and verified mastery."""
    if questions_answered < MIN_QUESTIONS_FOR_DIAGNOSIS:
        return (
            "insufficient_data",
            "Needs More Data",
            f"Only {questions_answered} question(s) answered. Complete at least {MIN_QUESTIONS_FOR_DIAGNOSIS} questions before diagnosing performance.",
        )

    if accuracy_pct < 60.0:
        return (
            "weakness",
            "Needs Practice",
            f"{accuracy_pct:.0f}% accuracy across {questions_answered} questions shows this topic needs extra review.",
        )

    if accuracy_pct < 80.0:
        return (
            "developing",
            "Getting There",
            f"{accuracy_pct:.0f}% accuracy across {questions_answered} questions shows partial understanding with room to grow.",
        )

    if questions_answered < MIN_QUESTIONS_FOR_MASTERY:
        return (
            "promising",
            "Promising (Verify with 1 More Quiz)",
            f"{accuracy_pct:.0f}% accuracy on 1 quiz ({questions_answered} questions). Complete 1 more quiz to confirm consistent mastery.",
        )

    return (
        "strength",
        "Strong Topic",
        f"{accuracy_pct:.0f}% accuracy across {questions_answered} questions shows consistent mastery.",
    )


def _compute_trend(attempt_percentages: list[float]) -> TopicTrend:
    if len(attempt_percentages) <= 1:
        return "single_attempt"
    previous_avg = sum(attempt_percentages[:-1]) / len(attempt_percentages[:-1])
    latest = attempt_percentages[-1]
    if latest - previous_avg >= 10.0:
        return "improving"
    if previous_avg - latest >= 10.0:
        return "declining"
    return "steady"


def analyze_student_performance(student_id: str, db_path: str | None = None) -> WeaknessReport:
    """Compute evidence-based topic strengths, weaknesses, and trends from saved quiz data."""
    with get_connection(db_path) as conn:
        attempt_rows = conn.execute(
            """
            SELECT id, quiz_id, subject, topic, difficulty, score,
                   total_questions, percentage, mode, completed_at
            FROM quiz_attempts
            WHERE student_id = ?
            ORDER BY completed_at ASC
            """,
            (student_id,),
        ).fetchall()

        answer_rows = conn.execute(
            """
            SELECT subject, topic, subtopic, is_correct
            FROM quiz_answers
            WHERE student_id = ?
            """,
            (student_id,),
        ).fetchall()

    attempts_by_topic: dict[tuple[str, str], list[float]] = defaultdict(list)
    recent_attempts: list[QuizAttemptSummary] = []

    for row in attempt_rows:
        key = (row["subject"], row["topic"])
        attempts_by_topic[key].append(float(row["percentage"]))
        recent_attempts.append(
            QuizAttemptSummary(
                attempt_id=row["id"],
                quiz_id=row["quiz_id"],
                subject=row["subject"],
                topic=row["topic"],
                difficulty=row["difficulty"],
                score=row["score"],
                total_questions=row["total_questions"],
                percentage=round(float(row["percentage"]), 1),
                mode=row["mode"],
                completed_at=row["completed_at"],
            )
        )

    topic_totals: dict[tuple[str, str], dict] = defaultdict(
        lambda: {"total": 0, "correct": 0, "wrong_subtopics": defaultdict(int)}
    )
    for row in answer_rows:
        key = (row["subject"], row["topic"])
        topic_totals[key]["total"] += 1
        if int(row["is_correct"]) == 1:
            topic_totals[key]["correct"] += 1
        else:
            topic_totals[key]["wrong_subtopics"][row["subtopic"]] += 1

    all_topics: list[TopicPerformance] = []
    strengths: list[TopicPerformance] = []
    weaknesses: list[TopicPerformance] = []
    developing: list[TopicPerformance] = []
    insufficient_data: list[TopicPerformance] = []

    for (subject, topic), stats in topic_totals.items():
        total = stats["total"]
        correct = stats["correct"]
        accuracy_pct = round((correct / total) * 100.0, 1) if total > 0 else 0.0
        status, status_label, evidence_note = _classify_topic(total, accuracy_pct)
        attempt_pcts = attempts_by_topic.get((subject, topic), [])
        trend = _compute_trend(attempt_pcts)
        weak_subtopics = [
            sub
            for sub, _count in sorted(
                stats["wrong_subtopics"].items(), key=lambda item: item[1], reverse=True
            )
        ]
        struggle_summary, revision_focus, recommended_action, recommended_action_type = (
            _build_beginner_guidance(
                topic=topic,
                status=status,
                questions_answered=total,
                correct_count=correct,
                accuracy_pct=accuracy_pct,
                weak_subtopics=weak_subtopics,
            )
        )

        perf = TopicPerformance(
            subject=subject,
            topic=topic,
            attempts_count=len(attempt_pcts),
            questions_answered=total,
            correct_count=correct,
            accuracy_pct=accuracy_pct,
            status=status,
            status_label=status_label,
            evidence_note=evidence_note,
            trend=trend,
            weak_subtopics=weak_subtopics,
            struggle_summary=struggle_summary,
            revision_focus=revision_focus,
            recommended_action=recommended_action,
            recommended_action_type=recommended_action_type,
        )
        all_topics.append(perf)

        if status == "weakness":
            weaknesses.append(perf)
        elif status == "developing":
            developing.append(perf)
        elif status == "strength":
            strengths.append(perf)
        elif status == "promising":
            # Promising topics need more evidence before claiming verified mastery
            insufficient_data.append(perf)
        else:
            insufficient_data.append(perf)

    # Sort weaknesses lowest accuracy first, strengths highest accuracy first
    weaknesses.sort(key=lambda t: t.accuracy_pct)
    developing.sort(key=lambda t: t.accuracy_pct)
    strengths.sort(key=lambda t: t.accuracy_pct, reverse=True)
    all_topics.sort(key=lambda t: (t.accuracy_pct, -t.questions_answered))

    total_attempts = len(attempt_rows)
    total_questions_answered = len(answer_rows)
    total_correct = sum(1 for r in answer_rows if int(r["is_correct"]) == 1)
    average_score_pct = (
        round((total_correct / total_questions_answered) * 100.0, 1)
        if total_questions_answered > 0
        else None
    )

    if total_attempts == 0:
        sufficiency_note = (
            "No diagnostic quizzes completed yet. Take your first 5-question quiz to start "
            "building evidence-based mastery tracking."
        )
    elif not strengths and total_attempts > 0:
        sufficiency_note = (
            f"Based on {total_attempts} completed quiz attempt(s) ({total_questions_answered} questions). "
            f"At least {MIN_QUESTIONS_FOR_MASTERY} questions (>=2 quizzes) at >=80% accuracy are required "
            "per topic before confirming mastery."
        )
    else:
        sufficiency_note = (
            f"Analysis grounded in {total_attempts} completed quiz attempt(s) and {total_questions_answered} "
            "recorded answers."
        )

    return WeaknessReport(
        student_id=student_id,
        total_attempts=total_attempts,
        total_questions_answered=total_questions_answered,
        average_score_pct=average_score_pct,
        strengths=strengths,
        weaknesses=weaknesses,
        developing=developing,
        insufficient_data=insufficient_data,
        all_topics=all_topics,
        recent_attempts=list(reversed(recent_attempts)),
        data_sufficiency_note=sufficiency_note,
    )
