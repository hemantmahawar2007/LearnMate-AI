const API_BASE = '/api';

export class ApiError extends Error {
  constructor(message, status, canFallbackDemo = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.canFallbackDemo = canFallbackDemo;
  }
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (response.status === 204) {
    return null;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const detail =
      typeof data?.detail === 'string'
        ? data.detail
        : Array.isArray(data?.detail)
          ? data.detail.map((d) => d.msg || 'Invalid input').join('; ')
          : `Request failed (${response.status})`;
    throw new ApiError(detail, response.status, Boolean(data?.can_fallback_demo));
  }

  return data;
}

export const api = {
  health: () => request('/health'),

  listStudents: () => request('/students'),
  createStudent: (payload) =>
    request('/students', { method: 'POST', body: JSON.stringify(payload) }),
  updateStudent: (studentId, payload) =>
    request(`/students/${studentId}`, { method: 'PUT', body: JSON.stringify(payload) }),
  getDashboard: (studentId) => request(`/students/${studentId}/dashboard`),

  generateQuiz: (payload) =>
    request('/quiz/generate', { method: 'POST', body: JSON.stringify(payload) }),
  submitQuiz: (quizId, payload) =>
    request(`/quiz/${quizId}/submit`, { method: 'POST', body: JSON.stringify(payload) }),
  getQuizResults: (quizId, studentId) =>
    request(`/quiz/${quizId}/results?student_id=${encodeURIComponent(studentId)}`),

  getWeaknessReport: (studentId) => request(`/students/${studentId}/weakness-report`),
  getLearningPath: (studentId) => request(`/students/${studentId}/learning-path`),
  refreshLearningPath: (studentId) =>
    request(`/students/${studentId}/learning-path/refresh`, { method: 'POST' }),
  updateRecommendation: (studentId, recommendationId, completed) =>
    request(`/students/${studentId}/recommendations/${recommendationId}`, {
      method: 'PATCH',
      body: JSON.stringify({ completed }),
    }),

  getTutorHistory: (studentId) => request(`/students/${studentId}/tutor/history`),
  clearTutorHistory: (studentId) =>
    request(`/students/${studentId}/tutor/history`, { method: 'DELETE' }),
  sendTutorMessage: (payload) =>
    request('/tutor/chat', { method: 'POST', body: JSON.stringify(payload) }),
};
