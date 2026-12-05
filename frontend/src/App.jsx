import React, { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { api } from './services/api';
import Navbar from './components/Navbar';
import WelcomePage from './pages/WelcomePage';
import OnboardingPage from './pages/OnboardingPage';
import DashboardPage from './pages/DashboardPage';
import QuizPage from './pages/QuizPage';
import WeaknessPage from './pages/WeaknessPage';
import LearningPathPage from './pages/LearningPathPage';
import TutorPage from './pages/TutorPage';

const STORAGE_KEY = 'learnmate_student_id';

export default function App() {
  const [view, setView] = useState('welcome');
  const [aiMode, setAiMode] = useState('demo');
  const [students, setStudents] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [bootstrapping, setBootstrapping] = useState(true);
  const [bootError, setBootError] = useState('');

  const [presetQuizTopic, setPresetQuizTopic] = useState(null);
  const [presetTutor, setPresetTutor] = useState(null);
  const [reviewQuizResult, setReviewQuizResult] = useState(null);

  const loadDashboard = useCallback(async (studentId) => {
    const data = await api.getDashboard(studentId);
    setDashboard(data);
    if (data?.ai_mode) setAiMode(data.ai_mode);
    return data;
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [health, savedStudents] = await Promise.all([
          api.health(),
          api.listStudents(),
        ]);
        if (!active) return;

        setAiMode(health?.ai_mode || 'demo');
        setStudents(savedStudents || []);

        const storedId = localStorage.getItem(STORAGE_KEY);
        if (storedId && savedStudents?.some((s) => s.id === storedId)) {
          await loadDashboard(storedId);
          if (active) setView('dashboard');
        }
      } catch (err) {
        if (active) setBootError(err.message || 'Unable to connect to LearnMate AI backend.');
      } finally {
        if (active) setBootstrapping(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [loadDashboard]);

  const handleSelectStudent = async (student) => {
    localStorage.setItem(STORAGE_KEY, student.id);
    await loadDashboard(student.id);
    setEditingProfile(false);
    setView('dashboard');
  };

  const handleSaveProfile = async (payload) => {
    if (editingProfile && dashboard?.student) {
      await api.updateStudent(dashboard.student.id, payload);
      await loadDashboard(dashboard.student.id);
      const updatedList = await api.listStudents();
      setStudents(updatedList);
      setEditingProfile(false);
      setView('dashboard');
    } else {
      const created = await api.createStudent(payload);
      localStorage.setItem(STORAGE_KEY, created.id);
      const updatedList = await api.listStudents();
      setStudents(updatedList);
      await loadDashboard(created.id);
      setEditingProfile(false);
      setView('dashboard');
    }
  };

  const refreshActiveDashboard = async () => {
    if (dashboard?.student?.id) {
      await loadDashboard(dashboard.student.id);
    }
  };

  const handleStartQuizForTopic = (subject, topic) => {
    setReviewQuizResult(null);
    setPresetQuizTopic({ subject, topic, ts: Date.now() });
    setView('quiz');
  };

  const handleViewQuizSolutions = async (quizId) => {
    if (!dashboard?.student?.id) return;
    setBootError('');
    try {
      const result = await api.getQuizResults(quizId, dashboard.student.id);
      setReviewQuizResult({ ...result, _ts: Date.now() });
      setView('quiz');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setBootError(err.message || 'Could not load quiz solutions.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenTutorForTopic = (subject, topic, prompt = '', autoSend = false) => {
    setPresetTutor({ subject, topic, prompt, autoSend, ts: Date.now() });
    setView('tutor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (bootstrapping) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B1020] text-[#96A6C8]">
        <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-[#397BFF]" />
        <span className="text-sm font-medium">Loading LearnMate AI...</span>
      </div>
    );
  }

  const activeStudent = dashboard?.student || null;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        currentView={view}
        onNavigate={(nextView) => {
          setEditingProfile(false);
          setReviewQuizResult(null);
          setBootError('');
          setView(nextView);
        }}
        student={activeStudent}
        aiMode={aiMode}
        onEditProfile={() => {
          setEditingProfile(true);
          setReviewQuizResult(null);
          setBootError('');
          setView('onboarding');
        }}
      />

      {bootError && (
        <div
          role="alert"
          className="mx-auto mt-4 max-w-4xl rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          {bootError}
        </div>
      )}

      <main className="flex-1">
        {view === 'welcome' && (
          <WelcomePage
            existingStudents={students}
            onStartOnboarding={() => {
              setEditingProfile(false);
              setView('onboarding');
            }}
            onSelectStudent={handleSelectStudent}
          />
        )}

        {view === 'onboarding' && (
          <OnboardingPage
            initialProfile={editingProfile ? activeStudent : null}
            onSave={handleSaveProfile}
            onCancel={() => {
              setEditingProfile(false);
              setView(activeStudent ? 'dashboard' : 'welcome');
            }}
          />
        )}

        {view === 'dashboard' && dashboard && (
          <DashboardPage
            dashboard={dashboard}
            onNavigate={(nextView) => {
              setReviewQuizResult(null);
              setView(nextView);
            }}
            onStartQuizForTopic={handleStartQuizForTopic}
            onOpenTutorForTopic={handleOpenTutorForTopic}
            onViewQuizSolutions={handleViewQuizSolutions}
          />
        )}

        {view === 'quiz' && activeStudent && (
          <QuizPage
            student={activeStudent}
            presetTopic={presetQuizTopic}
            initialResult={reviewQuizResult}
            onQuizCompleted={refreshActiveDashboard}
            onNavigate={(nextView) => {
              setReviewQuizResult(null);
              setView(nextView);
            }}
            onOpenTutorForTopic={handleOpenTutorForTopic}
          />
        )}

        {view === 'weakness' && dashboard && (
          <WeaknessPage
            report={dashboard.weakness_report}
            onNavigate={(nextView) => {
              setReviewQuizResult(null);
              setView(nextView);
            }}
            onStartQuizForTopic={handleStartQuizForTopic}
            onOpenTutorForTopic={handleOpenTutorForTopic}
            onViewQuizSolutions={handleViewQuizSolutions}
          />
        )}

        {view === 'learning-path' && dashboard && (
          <LearningPathPage
            student={activeStudent}
            learningPath={dashboard.learning_path}
            onPathUpdated={refreshActiveDashboard}
            onStartQuizForTopic={handleStartQuizForTopic}
            onOpenTutorForTopic={handleOpenTutorForTopic}
          />
        )}

        {view === 'tutor' && dashboard && (
          <TutorPage
            student={activeStudent}
            weaknessReport={dashboard.weakness_report}
            presetTutor={presetTutor}
            aiMode={aiMode}
          />
        )}
      </main>
    </div>
  );
}
