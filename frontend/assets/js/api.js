/**
 * API Client Module
 */
(function(window) {
  'use strict';

  function getToken() {
    return sessionStorage.getItem('access_token');
  }

  function activeSemester(overrideSem) {
    return overrideSem || sessionStorage.getItem('academic_semester') || 'sem5';
  }

  function handleUnauthorized() {
    sessionStorage.removeItem('access_token');
    sessionStorage.removeItem('user_role');
    sessionStorage.removeItem('user_name');
    sessionStorage.removeItem('student_id');
    if (!window.location.pathname.endsWith('index.html') && window.location.pathname !== '/') {
      window.location.href = '/index.html';
    }
  }

  async function requestStrict(endpoint, options = {}) {
    const config = window.APP_CONFIG || { API_BASE: '/api/v1' };
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    };
    const token = getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${config.API_BASE}${endpoint}`, {
      ...options,
      headers
    });

    if (res.status === 401) {
      handleUnauthorized();
      throw new Error('Session expired or unauthorized. Redirecting to login.');
    }

    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(body.detail || body.message || `Request failed with status ${res.status}`);
    }

    return body;
  }

  async function request(endpoint, options = {}) {
    const config = window.APP_CONFIG || { API_BASE: '/api/v1', USE_MOCK: false };

    if (!config.USE_MOCK) {
      const headers = {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      };
      const token = getToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${config.API_BASE}${endpoint}`, {
        ...options,
        headers
      });

      if (res.status === 401) {
        handleUnauthorized();
        throw new Error('Unauthorized session. Redirecting to login.');
      }

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || errData.message || `Request failed with status ${res.status}`);
      }

      return await res.json();
    }

    return handleMockFallback(endpoint, options);
  }

  async function handleMockFallback(endpoint, options = {}) {
    await new Promise(resolve => setTimeout(resolve, 120));
    const mock = window.MockData;
    if (!mock) throw new Error('MockData is not loaded');

    const method = (options.method || 'GET').toUpperCase();
    const url = new URL(endpoint, 'http://localhost');
    const path = url.pathname;
    const searchParams = url.searchParams;

    if (path === '/auth/login' && method === 'POST') {
      const body = options.body ? JSON.parse(options.body) : {};
      const { username, password } = body;
      if (!username || !password) throw new Error('Username and password are required');
      let role = 'TEACHER';
      let name = 'Prof. A. S. Sharma';
      if (username.toLowerCase().includes('admin')) {
        role = 'ADMIN';
        name = 'Head of Department (Admin)';
      } else if (username.toLowerCase().includes('student')) {
        role = 'STUDENT';
        name = 'Aditya Kulkarni (Student)';
      }
      return { access_token: 'mock-jwt-token', token_type: 'bearer', role, name, department: 'Computer Engineering', student_id: 'STU101' };
    }

    if (path === '/analytics/class-summary') {
      return mock.getClassSummary(searchParams.get('division') || 'ALL', searchParams.get('semester') || activeSemester());
    }

    if (path === '/students' && method === 'GET') {
      const sem = searchParams.get('semester') || activeSemester();
      let list = [...mock.getStudentPool(sem)];
      const div = searchParams.get('division');
      const risk = searchParams.get('risk');
      const q = (searchParams.get('q') || '').toLowerCase().trim();
      const page = parseInt(searchParams.get('page') || '1', 10);
      const pageSize = parseInt(searchParams.get('page_size') || '10', 10);
      if (div && div !== 'ALL') list = list.filter(s => s.division === div);
      if (risk && risk !== 'ALL') list = list.filter(s => s.risk_level.toUpperCase() === risk.toUpperCase());
      if (q) list = list.filter(s => s.name.toLowerCase().includes(q) || s.roll.toLowerCase().includes(q) || s.id.toLowerCase().includes(q));
      const total = list.length;
      return { items: list.slice((page - 1) * pageSize, page * pageSize), total, page, total_pages: Math.ceil(total / pageSize) || 1, page_size: pageSize, semester: sem };
    }

    throw new Error(`Mock fallback disabled/unhandled for ${method} ${endpoint}`);
  }

  window.API = {
    request,
    requestStrict,
    login: (username, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
    getClassSummary: (params = {}) => {
      const qs = new URLSearchParams({ semester: activeSemester(), ...params }).toString();
      return request(`/analytics/class-summary?${qs}`);
    },
    getStudents: (params = {}) => {
      const clean = { semester: activeSemester(), ...params };
      Object.keys(clean).forEach(k => (clean[k] === undefined || clean[k] === null || clean[k] === '') && delete clean[k]);
      const qs = new URLSearchParams(clean).toString();
      return request(`/students?${qs}`);
    },
    getStudentById: (id, sem) => request(`/students/${encodeURIComponent(id)}?semester=${encodeURIComponent(activeSemester(sem))}`),
    getPrediction: (id, sem) => request(`/predictions/${encodeURIComponent(id)}?semester=${encodeURIComponent(activeSemester(sem))}`),
    getExplanation: (id, sem) => request(`/explanations/${encodeURIComponent(id)}?semester=${encodeURIComponent(activeSemester(sem))}`),
    getSubjects: (id, sem) => request(`/analytics/${encodeURIComponent(id)}/subjects?semester=${encodeURIComponent(activeSemester(sem))}`),
    getTrends: (id, sem) => request(`/analytics/${encodeURIComponent(id)}/trends?semester=${encodeURIComponent(activeSemester(sem))}`),
    getRecommendations: (id, sem) => request(`/recommendations/${encodeURIComponent(id)}?semester=${encodeURIComponent(activeSemester(sem))}`),
    updateRecommendation: (studentId, recId, assigned) => request(`/recommendations/${encodeURIComponent(studentId)}/${recId}`, { method: 'PATCH', body: JSON.stringify({ assigned }) }),
    simulateWhatIf: (studentId, overrides, sem) => request('/simulator/what-if', { method: 'POST', body: JSON.stringify({ student_id: studentId, overrides, semester: activeSemester(sem) }) }),
    getInterventions: (params = {}) => {
      const clean = { ...params };
      Object.keys(clean).forEach(k => (clean[k] === undefined || clean[k] === null || clean[k] === '') && delete clean[k]);
      const qs = new URLSearchParams(clean).toString();
      return request(`/interventions${qs ? '?' + qs : ''}`);
    },
    createIntervention: (data) => request('/interventions', { method: 'POST', body: JSON.stringify({ semester: activeSemester(), ...data }) }),
    updateIntervention: (id, data) => request(`/interventions/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    getSubjectsCatalog: (sem) => request(`/subjects?semester=${encodeURIComponent(activeSemester(sem))}`),
    postAttendance: (data) => request('/attendance', { method: 'POST', body: JSON.stringify(data) }),
    postAssessments: (data) => request('/assessments', { method: 'POST', body: JSON.stringify(data) }),
    postAssignments: (data) => request('/assignments', { method: 'POST', body: JSON.stringify(data) }),
    postImports: (data) => request('/imports', { method: 'POST', body: JSON.stringify({ semester: activeSemester(), ...data }) }),

    // Pre-Trained Logistic Regression v2 Endpoints
    getSystemHealth: () => requestStrict('/health', { method: 'GET' }),
    predictV2: (payload) => requestStrict('/predict', { method: 'POST', body: JSON.stringify(payload) }),
    predictBatchV2: (records) => requestStrict('/predict/batch', { method: 'POST', body: JSON.stringify({ records }) })
  };
})(window);