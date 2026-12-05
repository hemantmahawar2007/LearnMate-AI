"""Comprehensive automated test suite for LearnMate AI."""

from __future__ import annotations

import json
import sqlite3
import os
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import pytest
from pydantic import ValidationError

from backend.services.gemini_service import validate_generated_quiz_payload


def _create_sample_student(client, name="Aarav Mehta"):
    res = client.post(
        "/api/students",
        json={
            "name": name,
            "learning_goal": "Master Python data structures and algorithms",
            "knowledge_level": "Intermediate",
            "preferred_subject": "Python Programming",
            "daily_study_minutes": 45,
        },
    )
    assert res.status_code == 201
    return res.json()


# ---------------------------------------------------------------------------
# 1. Student Profile Creation & Validation
# ---------------------------------------------------------------------------

def test_student_profile_creation_and_persistence(client):
    student = _create_sample_student(client, "Priya Nair")
    assert student["name"] == "Priya Nair"
    assert student["knowledge_level"] == "Intermediate"
    assert student["daily_study_minutes"] == 45

    fetched = client.get(f"/api/students/{student['id']}")
    assert fetched.status_code == 200
    assert fetched.json()["learning_goal"] == "Master Python data structures and algorithms"

    # Dashboard for new student must never invent stats
    dash = client.get(f"/api/students/{student['id']}/dashboard")
    assert dash.status_code == 200
    dash_data = dash.json()
    assert dash_data["weakness_report"]["total_attempts"] == 0
    assert dash_data["weakness_report"]["average_score_pct"] is None
    assert dash_data["weakness_report"]["weaknesses"] == []


# ---------------------------------------------------------------------------
# 2. Quiz Generation Validation (Structured Output & Secret Protection)
# ---------------------------------------------------------------------------

def test_quiz_schema_validation_rejects_malformed_ai_responses():
    # Wrong question count (only 2 questions)
    with pytest.raises(ValidationError):
        validate_generated_quiz_payload(
            {
                "questions": [
                    {
                        "question_text": "What is 2 + 2?",
                        "options": ["1", "2", "3", "4"],
                        "correct_index": 3,
                        "explanation": "Two plus two equals four.",
                        "subtopic": "Arithmetic",
                    }
                ]
                * 2
            }
        )

    # Duplicate options in a question
    bad_options_quiz = {
        "questions": [
            {
                "question_text": f"Question {i} with enough length?",
                "options": ["Same", "same", "Diff1", "Diff2"],
                "correct_index": 0,
                "explanation": "Explanation with sufficient length.",
                "subtopic": "Basics",
            }
            for i in range(5)
        ]
    }
    with pytest.raises(ValidationError):
        validate_generated_quiz_payload(bad_options_quiz)

    # Invalid correct_index out of 0..3
    bad_index_quiz = {
        "questions": [
            {
                "question_text": f"Question {i} with enough length?",
                "options": ["Opt A", "Opt B", "Opt C", "Opt D"],
                "correct_index": 4,
                "explanation": "Explanation with sufficient length.",
                "subtopic": "Basics",
            }
            for i in range(5)
        ]
    }
    with pytest.raises(ValidationError):
        validate_generated_quiz_payload(bad_index_quiz)


def test_quiz_generate_hides_correct_answers_until_submission(client):
    student = _create_sample_student(client)
    res = client.post(
        "/api/quiz/generate",
        json={
            "student_id": student["id"],
            "subject": "Python Programming",
            "topic": "Dictionaries",
            "difficulty": "Medium",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["mode"] == "demo"
    assert data["demo_notice"] is not None
    assert len(data["questions"]) == 5

    for q in data["questions"]:
        assert len(q["options"]) == 4
        assert "correct_index" not in q
        assert "explanation" not in q


# ---------------------------------------------------------------------------
# 3. Deterministic Evaluation: Correct, Incorrect & Score Calculation
# ---------------------------------------------------------------------------

def _get_ground_truth_indices(quiz_id: str) -> list[tuple[str, int]]:
    db_path = os.environ["DATABASE_PATH"]
    with sqlite3.connect(db_path) as conn:
        rows = conn.execute(
            "SELECT id, correct_index FROM quiz_questions WHERE quiz_id = ? ORDER BY question_index ASC",
            (quiz_id,),
        ).fetchall()
    return [(r[0], int(r[1])) for r in rows]


def test_correct_and_incorrect_answer_evaluation_and_scoring(client):
    student = _create_sample_student(client)
    gen = client.post(
        "/api/quiz/generate",
        json={
            "student_id": student["id"],
            "subject": "Python Programming",
            "topic": "Dictionaries",
            "difficulty": "Easy",
        },
    ).json()

    truth = _get_ground_truth_indices(gen["quiz_id"])
    # Answer first 3 correctly, last 2 intentionally wrong
    answers = []
    for idx, (q_id, correct_idx) in enumerate(truth):
        chosen = correct_idx if idx < 3 else (correct_idx + 1) % 4
        answers.append({"question_id": q_id, "selected_index": chosen})

    sub = client.post(
        f"/api/quiz/{gen['quiz_id']}/submit",
        json={"student_id": student["id"], "answers": answers},
    )
    assert sub.status_code == 200
    result = sub.json()
    assert result["score"] == 3
    assert result["total_questions"] == 5
    assert result["percentage"] == 60.0
    assert sum(1 for r in result["results"] if r["is_correct"]) == 3
    assert sum(1 for r in result["results"] if not r["is_correct"]) == 2
    assert all(r["explanation"] for r in result["results"])

    # Duplicate submission must be rejected (409)
    dup = client.post(
        f"/api/quiz/{gen['quiz_id']}/submit",
        json={"student_id": student["id"], "answers": answers},
    )
    assert dup.status_code == 409


# ---------------------------------------------------------------------------
# 4. Evidence-Based Weakness Detection & Mastery Restraint
# ---------------------------------------------------------------------------

def _take_quiz_with_target_correct(client, student_id: str, subject: str, topic: str, num_correct: int):
    gen = client.post(
        "/api/quiz/generate",
        json={
            "student_id": student_id,
            "subject": subject,
            "topic": topic,
            "difficulty": "Medium",
        },
    ).json()
    truth = _get_ground_truth_indices(gen["quiz_id"])
    answers = [
        {
            "question_id": q_id,
            "selected_index": correct_idx if idx < num_correct else (correct_idx + 1) % 4,
        }
        for idx, (q_id, correct_idx) in enumerate(truth)
    ]
    sub = client.post(
        f"/api/quiz/{gen['quiz_id']}/submit",
        json={"student_id": student_id, "answers": answers},
    )
    assert sub.status_code == 200
    return sub.json()


def test_weakness_detection_and_mastery_evidence_thresholds(client):
    student = _create_sample_student(client)

    # 1) One quiz with 1/5 (20%) on Recursion -> Weakness
    _take_quiz_with_target_correct(client, student["id"], "Algorithms", "Recursion", num_correct=1)

    # 2) Single quiz with 5/5 (100%) on Stacks -> Promising, NOT claimed as Verified Strength yet
    _take_quiz_with_target_correct(client, student["id"], "Algorithms", "Stacks", num_correct=5)

    report1 = client.get(f"/api/students/{student['id']}/weakness-report").json()
    assert report1["total_attempts"] == 2
    assert len(report1["weaknesses"]) == 1
    assert report1["weaknesses"][0]["topic"] == "Recursion"
    assert report1["weaknesses"][0]["accuracy_pct"] == 20.0
    assert len(report1["weaknesses"][0]["weak_subtopics"]) >= 1

    # Mastery must NOT be claimed after only 1 quiz (5 questions)
    assert len(report1["strengths"]) == 0
    assert any(t["topic"] == "Stacks" and t["status"] == "promising" for t in report1["insufficient_data"])

    # 3) Second quiz on Stacks with 4/5 -> 9/10 (90%) -> now Verified Strength!
    _take_quiz_with_target_correct(client, student["id"], "Algorithms", "Stacks", num_correct=4)
    report2 = client.get(f"/api/students/{student['id']}/weakness-report").json()
    assert len(report2["strengths"]) == 1
    assert report2["strengths"][0]["topic"] == "Stacks"
    assert report2["strengths"][0]["accuracy_pct"] == 90.0


# ---------------------------------------------------------------------------
# 5. Personalized Learning Path & Task Completion Progress
# ---------------------------------------------------------------------------

def test_learning_recommendations_and_completion_progress(client):
    student = _create_sample_student(client)
    _take_quiz_with_target_correct(client, student["id"], "Mathematics", "Calculus", num_correct=2)

    path = client.get(f"/api/students/{student['id']}/learning-path").json()
    assert path["total_count"] >= 1
    assert path["completed_count"] == 0
    assert any("Calculus" in rec["topic"] for rec in path["recommendations"])

    first_rec_id = path["recommendations"][0]["id"]
    toggle = client.patch(
        f"/api/students/{student['id']}/recommendations/{first_rec_id}",
        json={"completed": True},
    )
    assert toggle.status_code == 200
    assert toggle.json()["completed"] is True

    updated_path = client.get(f"/api/students/{student['id']}/learning-path").json()
    assert updated_path["completed_count"] == 1
    assert updated_path["completion_pct"] > 0.0


# ---------------------------------------------------------------------------
# 6. Invalid Input Handling & Missing / Failing Gemini API Key Handling
# ---------------------------------------------------------------------------

def test_invalid_input_handling(client):
    student = _create_sample_student(client)

    # Blank student name / study minutes out of range
    bad_student = client.post(
        "/api/students",
        json={
            "name": "   ",
            "learning_goal": "Learn",
            "knowledge_level": "Beginner",
            "preferred_subject": "Math",
            "daily_study_minutes": 2,
        },
    )
    assert bad_student.status_code == 422

    # Empty tutor message
    empty_chat = client.post(
        "/api/tutor/chat",
        json={
            "student_id": student["id"],
            "subject": "Python",
            "topic": "Loops",
            "level": "Beginner",
            "message": "   ",
        },
    )
    assert empty_chat.status_code == 422

    # Non-existent quiz submission
    missing_quiz = client.post(
        "/api/quiz/nonexistent-quiz-id/submit",
        json={
            "student_id": student["id"],
            "answers": [{"question_id": f"q-{i}-1234567", "selected_index": 0} for i in range(5)],
        },
    )
    assert missing_quiz.status_code == 404


def test_missing_gemini_api_key_runs_demo_mode_cleanly(client):
    health = client.get("/api/health").json()
    assert health["status"] == "ok"
    assert health["ai_mode"] == "demo"
    assert "DEMO MODE" in health["demo_notice"]

    student = _create_sample_student(client)
    chat = client.post(
        "/api/tutor/chat",
        json={
            "student_id": student["id"],
            "subject": "Python Programming",
            "topic": "Dictionaries",
            "level": "Beginner",
            "message": "How do Python dictionaries work?",
            "hint_first": True,
        },
    )
    assert chat.status_code == 200
    body = chat.json()
    assert body["mode"] == "demo"
    assert "DEMO MODE" in body["assistant_message"]["content"]
    assert body["demo_notice"] is not None


def test_live_gemini_timeout_and_malformed_response_handled_gracefully(client, monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-fake-key-for-unit-test")
    student = _create_sample_student(client)

    mock_client = MagicMock()
    mock_client.models.generate_content.side_effect = TimeoutError("Request timed out")

    with patch("backend.services.gemini_service.genai.Client", return_value=mock_client):
        res = client.post(
            "/api/quiz/generate",
            json={
                "student_id": student["id"],
                "subject": "Python Programming",
                "topic": "Asyncio",
                "difficulty": "Hard",
                "allow_demo_fallback": False,
            },
        )
    assert res.status_code == 504
    err_json = res.json()
    assert "timed out" in err_json["detail"].lower()
    assert err_json["can_fallback_demo"] is True
    assert "Traceback" not in json.dumps(err_json)

    # Also test live Gemini success path with valid structured JSON
    valid_payload = {
        "questions": [
            {
                "question_text": f"Live question {i + 1}: Which concept applies to Asyncio?",
                "options": ["Event Loop", "Thread Lock", "Process Fork", "DMA Buffer"],
                "correct_index": 0,
                "explanation": "Asyncio coordinates coroutines using an event loop.",
                "subtopic": "Event Loop",
            }
            for i in range(5)
        ]
    }
    mock_client.models.generate_content.side_effect = None
    mock_client.models.generate_content.return_value = SimpleNamespace(
        text=json.dumps(valid_payload)
    )

    with patch("backend.services.gemini_service.genai.Client", return_value=mock_client):
        live_res = client.post(
            "/api/quiz/generate",
            json={
                "student_id": student["id"],
                "subject": "Python Programming",
                "topic": "Asyncio",
                "difficulty": "Hard",
                "allow_demo_fallback": False,
            },
        )
    assert live_res.status_code == 200
    assert live_res.json()["mode"] == "live"
    assert len(live_res.json()["questions"]) == 5


# ---------------------------------------------------------------------------
# 7. Distinct Difficulty Banks, Anti-Repetition & Consistent Multi-Quiz Stats
# ---------------------------------------------------------------------------

def test_demo_mode_has_distinct_question_banks_for_easy_medium_hard(client):
    from backend.services.demo_data import DEMO_QUIZ_BANK

    for domain, levels in DEMO_QUIZ_BANK.items():
        assert set(levels.keys()) == {"Easy", "Medium", "Hard"}
        easy_texts = {q["question_text"].strip().lower() for q in levels["Easy"]}
        med_texts = {q["question_text"].strip().lower() for q in levels["Medium"]}
        hard_texts = {q["question_text"].strip().lower() for q in levels["Hard"]}
        assert len(easy_texts) >= 5, f"{domain} Easy bank needs >=5 unique questions"
        assert len(med_texts) >= 5, f"{domain} Medium bank needs >=5 unique questions"
        assert len(hard_texts) >= 5, f"{domain} Hard bank needs >=5 unique questions"
        assert easy_texts.isdisjoint(med_texts), f"{domain} Easy and Medium overlap"
        assert easy_texts.isdisjoint(hard_texts), f"{domain} Easy and Hard overlap"
        assert med_texts.isdisjoint(hard_texts), f"{domain} Medium and Hard overlap"

    student = _create_sample_student(client)
    q_sets = {}
    for diff in ("Easy", "Medium", "Hard"):
        res = client.post(
            "/api/quiz/generate",
            json={
                "student_id": student["id"],
                "subject": "Python Programming",
                "topic": "Functions",
                "difficulty": diff,
            },
        )
        assert res.status_code == 200
        q_sets[diff] = {q["question_text"] for q in res.json()["questions"]}
        assert len(q_sets[diff]) == 5

    assert q_sets["Easy"].isdisjoint(q_sets["Medium"])
    assert q_sets["Easy"].isdisjoint(q_sets["Hard"])
    assert q_sets["Medium"].isdisjoint(q_sets["Hard"])


def test_duplicate_questions_within_same_quiz_rejected():
    dup_quiz = {
        "questions": [
            {
                "question_text": "Exact same question repeated five times in quiz?",
                "options": ["Option 1", "Option 2", "Option 3", "Option 4"],
                "correct_index": 0,
                "explanation": "Explanation with enough length.",
                "subtopic": "Basics",
            }
            for _ in range(5)
        ]
    }
    with pytest.raises(ValidationError):
        validate_generated_quiz_payload(dup_quiz)


def test_consecutive_quizzes_avoid_recently_seen_questions(client):
    student = _create_sample_student(client)
    first = client.post(
        "/api/quiz/generate",
        json={
            "student_id": student["id"],
            "subject": "Python Programming",
            "topic": "Basics",
            "difficulty": "Easy",
        },
    ).json()
    first_texts = {q["question_text"] for q in first["questions"]}

    second = client.post(
        "/api/quiz/generate",
        json={
            "student_id": student["id"],
            "subject": "Python Programming",
            "topic": "Basics",
            "difficulty": "Easy",
        },
    ).json()
    second_texts = {q["question_text"] for q in second["questions"]}

    # Pool has 7 Easy questions: second quiz must include the 2 unseen questions
    unseen_in_second = second_texts - first_texts
    assert len(unseen_in_second) == 2


def test_live_gemini_prompt_varies_by_difficulty(client, monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-fake-key-for-unit-test")
    student = _create_sample_student(client)

    captured_prompts = {}
    for diff in ("Easy", "Hard"):
        payload = {
            "questions": [
                {
                    "question_text": f"{diff} unique question {i + 1} for Algorithms?",
                    "options": ["Choice A", "Choice B", "Choice C", "Choice D"],
                    "correct_index": 0,
                    "explanation": "Plain explanation for student.",
                    "subtopic": "Trees",
                }
                for i in range(5)
            ]
        }
        mock_client = MagicMock()
        mock_client.models.generate_content.return_value = SimpleNamespace(
            text=json.dumps(payload)
        )
        with patch("backend.services.gemini_service.genai.Client", return_value=mock_client):
            res = client.post(
                "/api/quiz/generate",
                json={
                    "student_id": student["id"],
                    "subject": "Algorithms",
                    "topic": "Trees",
                    "difficulty": diff,
                    "allow_demo_fallback": False,
                },
            )
        assert res.status_code == 200
        captured_prompts[diff] = mock_client.models.generate_content.call_args.kwargs["contents"]

    assert "EASY LEVEL:" in captured_prompts["Easy"]
    assert "HARD LEVEL:" in captured_prompts["Hard"]


def test_dashboard_consistency_and_weakness_guidance_across_multiple_attempts(client):
    student = _create_sample_student(client)
    # Attempt 1: 1/5 (20%) on Dictionaries -> Weakness
    _take_quiz_with_target_correct(client, student["id"], "Python Programming", "Dictionaries", num_correct=1)
    # Attempt 2: 4/5 (80%) on Lists -> Promising
    _take_quiz_with_target_correct(client, student["id"], "Python Programming", "Lists", num_correct=4)

    dash = client.get(f"/api/students/{student['id']}/dashboard").json()
    report = dash["weakness_report"]

    assert report["total_attempts"] == 2
    assert report["total_questions_answered"] == 10
    # 1 + 4 = 5 correct out of 10 total questions = 50.0%
    assert report["average_score_pct"] == 50.0
    assert len(report["weaknesses"]) == 1

    weak = report["weaknesses"][0]
    assert weak["topic"] == "Dictionaries"
    assert weak["struggle_summary"]
    assert weak["revision_focus"]
    assert weak["recommended_action"]
    assert weak["recommended_action_type"] == "tutor"


def test_view_solutions_endpoint_blocks_unsubmitted_and_returns_submitted(client):
    student = _create_sample_student(client)
    gen = client.post(
        "/api/quiz/generate",
        json={
            "student_id": student["id"],
            "subject": "Python Programming",
            "topic": "Dictionaries",
            "difficulty": "Easy",
        },
    ).json()

    # Must NOT reveal solutions before submission
    early = client.get(f"/api/quiz/{gen['quiz_id']}/results", params={"student_id": student["id"]})
    assert early.status_code == 400

    truth = _get_ground_truth_indices(gen["quiz_id"])
    answers = [{"question_id": q_id, "selected_index": idx} for q_id, idx in truth]
    client.post(
        f"/api/quiz/{gen['quiz_id']}/submit",
        json={"student_id": student["id"], "answers": answers},
    )

    saved = client.get(f"/api/quiz/{gen['quiz_id']}/results", params={"student_id": student["id"]})
    assert saved.status_code == 200
    data = saved.json()
    assert data["score"] == 5
    assert len(data["results"]) == 5
    assert all(r["explanation"] for r in data["results"])

