# LearnMate AI – Your Adaptive Learning Companion

**Challenge:** The AI Learning Companion – PromptWars x PWIOI

LearnMate AI is an evidence-based adaptive learning companion built to close the loop between **assessment, diagnosis, explanation, practice, and measurable progress**. Unlike a generic AI chatbot that only answers isolated prompts, LearnMate AI evaluates a student's actual diagnostic quiz performance, separates real conceptual weaknesses from insufficient data, adapts AI tutoring depth to the student's level, and maintains a persistent personalized learning path.

---

## 1. Project Overview

LearnMate AI implements a unified adaptive workflow:

**ASSESS → IDENTIFY KNOWLEDGE GAPS → EXPLAIN → PRACTICE → MEASURE IMPROVEMENT**

Students onboard once with their goal, current level, preferred subject, and daily study budget. Every diagnostic quiz attempt is graded deterministically on the backend and stored in SQLite. Those verified results directly drive weakness detection, targeted revision recommendations, and context-aware AI tutoring.

---

## 2. Problem Statement

Students frequently rely on generic AI chat tools for studying, which introduces three recurring failures:

1. **Illusion of Mastery:** Reading plausible AI answers feels productive, even when fundamental gaps remain untested.
2. **Zero Evidence Grounding:** Generic chatbots do not know what a student actually answered right or wrong across attempts.
3. **One-Size-Fits-All Explanations:** Answers are rarely calibrated to a student's level, daily time budget, or prior mistakes, and often spoil full solutions before helping the student think.

---

## 3. Problem Being Solved

LearnMate AI solves this by making **verified quiz evidence the source of truth** for everything the platform recommends and explains:

- Never fabricates student scores or progress charts.
- Never trusts AI-generated scores without server-side deterministic evaluation.
- Never claims topic mastery after a single lucky quiz or fewer than 5 questions.
- Keeps the student's real weak topics and subtopics synchronized across the Dashboard, Weakness Analysis, Learning Path, and Adaptive AI Tutor.

---

## 4. Chosen Challenge Vertical

**The AI Learning Companion – PromptWars x PWIOI**

---

## 5. Core Features

1. **Adaptive AI Tutor**
   - Select any subject, topic, and explanation level (`Beginner`, `Intermediate`, `Advanced`).
   - Toggle **Hint-First Guidance** so the tutor offers conceptual hints and guiding first steps before revealing complete solutions.
   - Automatically grounds replies with the student's learning goal, conversation history, and saved weak topics.
   - Handles empty input, timeouts, rate limits, and missing API keys cleanly.

2. **Smart Diagnostic Quiz**
   - Generates **exactly 5** multiple-choice questions per quiz across `Easy`, `Medium`, and `Hard` difficulty.
   - Enforces 4 distinct options and 1 correct answer per question via strict Pydantic validation.
   - Keeps `correct_index` and `explanation` strictly server-side until submission.
   - Evaluates answers deterministically on the backend, prevents duplicate submission, and saves attempts and per-question responses.

3. **Evidence-Based Weakness Detection**
   - Analyzes actual stored `quiz_attempts` and `quiz_answers` per `(subject, topic)` and subtopic.
   - Explicitly separates **Insufficient Data** (`< 5` questions), **Needs Focus / Weakness** (`< 60%`), **Developing** (`60–79%`), **Promising** (`>= 80%` on only 1 quiz / `< 10` questions), and **Verified Strength** (`>= 80%` across `>= 10` questions).
   - Tracks multi-attempt trends (`improving`, `declining`, `steady`, `single_attempt`).

4. **Personalized Learning Path**
   - Recommends the next concrete study action grounded in real weak topics and daily study minutes.
   - Generates a focused revision summary and targeted practice prompts (enriched via Gemini when live AI is active, with deterministic fallback otherwise).
   - Allows students to mark recommendations complete/incomplete and persists progress in SQLite.

---

## 6. Adaptive Learning Workflow

1. **Welcome & Onboarding:** Capture student name, learning goal, knowledge level, preferred subject, and daily study time.
2. **Baseline / Topic Diagnostic Quiz:** Generate 5 targeted questions; evaluate answers on the server.
3. **Quiz Results & Explanations:** Review score, chosen vs. correct options, and concept explanations.
4. **Weakness Analysis:** Inspect categorized topics (`Weaknesses`, `Developing`, `Insufficient Data / Promising`, `Verified Strengths`) and missed subtopics.
5. **Personalized Learning Path:** Follow prioritized revision and practice actions sized to daily study time; mark tasks complete.
6. **Adaptive AI Tutor:** Jump directly from a weak topic or recommendation into a level-matched, hint-first tutoring session.
7. **Re-Assess & Measure:** Take follow-up quizzes to verify trend improvement and earn Verified Strength status (`>= 80%` over `>= 10` questions).

---

## 7. Technology Stack

- **Frontend:** React 19, Vite 6, JavaScript (ESM), Tailwind CSS v4, Lucide Icons
- **Backend:** Python, FastAPI, Pydantic v2, Uvicorn
- **AI Integration:** Official Google GenAI Python SDK (`google-genai`), structured JSON output (`response_schema`)
- **Database:** SQLite (`sqlite3` with parameterized queries and foreign keys enabled)
- **Testing:** Pytest + FastAPI `TestClient`
- **Deployment:** Single-container Docker + Google Cloud Run (`0.0.0.0:${PORT:-8080}`)

---

## 8. System Architecture

```
┌──────────────────────────────────────────────────────────┐
│                 React + Vite + Tailwind UI               │
│  Welcome · Onboarding · Dashboard · Quiz · Weakness ·    │
│  Learning Path · Adaptive AI Tutor                       │
└───────────────────────────┬──────────────────────────────┘
                            │ HTTP /api/* (same-origin in prod)
┌───────────────────────────▼──────────────────────────────┐
│                    FastAPI Backend                       │
│  ├─ /api/students     (Profiles & Aggregated Dashboard)  │
│  ├─ /api/quiz         (Generate & Deterministic Grade)   │
│  ├─ /api/students/... (Weakness Report & Learning Path)  │
│  ├─ /api/tutor/chat   (Context-Aware AI Tutoring)        │
│  └─ Static SPA Mount  (Serves frontend/dist in prod)     │
└──────────────┬─────────────────────────────┬─────────────┘
               │                             │
┌──────────────▼──────────────┐ ┌────────────▼─────────────┐
│   SQLite Persistence Layer  │ │  Google Gemini Service   │
│  students, quizzes,         │ │  google-genai SDK        │
│  quiz_questions,            │ │  Structured JSON + Retry │
│  quiz_attempts,             │ │  & Clearly Labeled       │
│  quiz_answers,              │ │  Demo Mode Fallback      │
│  recommendations,           │ └──────────────────────────┘
│  completed_tasks,           │
│  tutor_messages             │
└─────────────────────────────┘
```

---

## 9. AI Integration

- Uses the official `google-genai` SDK (`from google import genai`) reading `GEMINI_API_KEY` and `GEMINI_MODEL` strictly on the server.
- **Structured Quiz Output:** Uses `response_mime_type="application/json"` with `response_schema=GeneratedQuiz`, then validates exact count (`5`), 4 distinct non-empty options, and `correct_index` in `0..3` before saving.
- **Graceful Resilience & Demo Mode:**
  - If `GEMINI_API_KEY` is missing, the app clearly displays **DEMO MODE** banners, serves curated sample quizzes, runs local deterministic evaluation, and discloses that live AI features are unavailable.
  - If a live Gemini request hits rate limits (`429`) or times out (`504`), clean user-friendly error messages are returned (never stack traces) with an explicit option to use Demo Mode.

---

## 10. Security Decisions

- **Server-Side API Keys:** `GEMINI_API_KEY` is read exclusively by FastAPI and never bundled into `frontend/`.
- **Hidden Quiz Answers:** `PublicQuizQuestion` omits `correct_index` and `explanation` until `POST /api/quiz/{quiz_id}/submit`.
- **Tamper-Resistant Scoring:** Scores are computed deterministically on the backend from DB ground truth; duplicate quiz submissions return `409 Conflict`.
- **Input Validation & Sanitization:** Strict Pydantic length bounds, whitespace/control-character sanitization, and enum constraints on all endpoints.
- **Safe Database & Errors:** Parameterized SQLite queries everywhere; global FastAPI exception handlers prevent leaking stack traces.
- **Secret Hygiene:** `.env` is excluded via `.gitignore` and `.dockerignore`; `.env.example` documents required variables.

---

## 11. Testing Instructions

Activate the Python virtual environment and run the automated test suite:

```bash
source .venv/bin/activate
pytest -v
```

Automated tests in `tests/test_learnmate.py` verify:
- Student profile creation, persistence, and zero-fabrication dashboard state
- Strict schema rejection for malformed AI quiz responses
- Hidden `correct_index` / `explanation` before submission
- Deterministic correct/incorrect evaluation, score calculation, and duplicate-submit protection
- Evidence-based weakness detection and restraint against premature mastery claims
- Personalized learning path generation and completion progress updates
- Invalid input validation (`422`) and missing resource handling (`404`)
- Missing `GEMINI_API_KEY` Demo Mode behavior and mocked live Gemini timeout/success handling
- Distinct `Easy` / `Medium` / `Hard` Demo Mode banks, anti-repetition, and saved quiz solutions (`GET /api/quiz/{quiz_id}/results`)

---

## 12. Local Setup

### Prerequisites
- Python 3.11+
- Node.js 20+ and npm

### 1. Backend Setup
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

cp .env.example .env
# Edit .env and add your GEMINI_API_KEY (or leave blank to run in Demo Mode)
```

Start the FastAPI server:
```bash
uvicorn backend.main:app --reload --host 0.0.0.0 --port 8080
```

### 2. Frontend Development Server
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Vite automatically proxies `/api/*` requests to `http://127.0.0.1:8080`.

### 3. Single-Service Production Preview
```bash
cd frontend && npm run build && cd ..
uvicorn backend.main:app --host 0.0.0.0 --port 8080
```
Open `http://localhost:8080`.

---

## 13. Deployment Instructions (Google Cloud Run)

The `Dockerfile` builds the React frontend and serves both the API and static SPA through FastAPI on `0.0.0.0:${PORT:-8080}` with health check `/api/health`.

```bash
# Authenticate and set project
gcloud auth login
gcloud config set project YOUR_GCP_PROJECT_ID

# Deploy directly from source to Cloud Run
gcloud run deploy learnmate-ai \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars "GEMINI_MODEL=gemini-3.5-flash-lite,DATABASE_PATH=/tmp/learnmate.db" \
  --set-secrets "GEMINI_API_KEY=GEMINI_API_KEY:latest"
```

*(If deploying without Secret Manager for a quick hackathon test, pass `--set-env-vars "GEMINI_API_KEY=..."` or omit it to run in Demo Mode. For production persistence across container restarts, attach a Cloud Storage FUSE volume or Cloud SQL / Firestore.)*

---

## 14. Limitations and Assumptions

- **Cloud Run Storage:** Cloud Run container local filesystems (`/tmp/learnmate.db`) are ephemeral across cold starts or new revisions. For a production multi-instance deployment, mount a persistent volume (e.g., Cloud Storage FUSE with single-instance concurrency) or migrate `backend/database/db.py` to Cloud SQL / PostgreSQL.
- **Single-User Browser Session Scope:** Profiles are stored in SQLite and selected via `localStorage` without password authentication, prioritizing frictionless hackathon onboarding while avoiding storage of sensitive personal data.
- **Demo Mode Scope:** When `GEMINI_API_KEY` is omitted, quizzes draw from a curated local question bank and tutor responses provide structured study guides clearly labeled as `DEMO MODE` rather than live AI generation.
