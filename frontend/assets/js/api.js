/** FastAPI client. Demo data is used only after an explicit demo login. */
(function (window) {
  'use strict';

  const demoRecommendationState = new Map();

  function currentMode() {
    return window.Auth ? window.Auth.getUser().mode : window.APP_CONFIG.DEFAULT_MODE;
  }

  function currentSemester() {
    return sessionStorage.getItem('academic_semester') || 'sem5';
  }

  function queryString(params = {}) {
    const values = { ...params };
    Object.keys(values).forEach((key) => {
      if (values[key] === undefined || values[key] === null || values[key] === '') delete values[key];
    });
    return new URLSearchParams(values).toString();
  }

  function unauthorized() {
    ['access_token', 'user_role', 'user_name', 'student_id', 'app_mode'].forEach((key) => sessionStorage.removeItem(key));
    if (!window.location.pathname.endsWith('index.html') && window.location.pathname !== '/') {
      window.location.replace('/index.html');
    }
  }

  async function request(endpoint, options = {}, forceLive = false) {
    if (currentMode() === 'demo') {
      if (!forceLive) return handleDemo(endpoint, options);
      throw new Error('This feature requires a live authenticated faculty session. Please sign out and sign in with institutional credentials.');
    }

    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    const token = sessionStorage.getItem('access_token');
    if (token) headers.Authorization = `Bearer ${token}`;

    let response;
    try {
      response = await fetch(`${window.APP_CONFIG.API_BASE}${endpoint}`, { ...options, headers });
    } catch (error) {
      throw new Error(`The academic service could not be reached. Check that the FastAPI server is running. (${error.message})`);
    }

    const contentType = response.headers.get('content-type') || '';
    const payload = contentType.includes('application/json') ? await response.json() : null;
    if (response.status === 401 && endpoint !== '/auth/login') {
      unauthorized();
      throw new Error('Your session has expired. Sign in again.');
    }
    if (!response.ok) {
      const detail = payload && (payload.detail || payload.message);
      throw new Error(typeof detail === 'string' ? detail : `Request failed (${response.status}).`);
    }
    return payload;
  }

  async function handleDemo(endpoint, options = {}) {
    await new Promise((resolve) => setTimeout(resolve, 80));
    if (!window.MockData) throw new Error('Sample records are unavailable on this page.');

    const method = (options.method || 'GET').toUpperCase();
    const url = new URL(endpoint, window.location.origin);
    const path = url.pathname;
    const params = url.searchParams;
    const body = options.body ? JSON.parse(options.body) : {};
    const semester = params.get('semester') || currentSemester();
    const pool = window.MockData.getStudentPool(semester);
    const findStudentInPool = (id) => pool.find((student) => student.id === id || student.roll === id);

    if (path === '/auth/login' && method === 'POST') {
      const role = String(body.demo_role || '').toUpperCase();
      const known = {
        ADMIN: { name: 'Department administrator' },
        TEACHER: { name: 'Faculty member' },
        STUDENT: { name: pool[0].name, student_id: pool[0].id }
      };
      if (!known[role]) throw new Error('Choose one of the listed roles.');
      return { access_token: `demo-session-${Date.now()}`, token_type: 'bearer', role, ...known[role] };
    }

    if (path === '/analytics/class-summary') {
      return window.MockData.getClassSummary(params.get('division') || 'ALL', semester);
    }

    if (path === '/students' && method === 'GET') {
      let items = [...pool];
      const division = params.get('division');
      const risk = params.get('risk');
      const search = (params.get('q') || '').trim().toLowerCase();
      if (division && division !== 'ALL') items = items.filter((s) => s.division === division);
      if (risk && risk !== 'ALL') items = items.filter((s) => s.risk_level.toUpperCase() === risk.toUpperCase());
      if (search) items = items.filter((s) => [s.name, s.roll, s.id].some((value) => value.toLowerCase().includes(search)));

      const sort = params.get('sort') || (risk && risk.toUpperCase() === 'HIGH' ? 'p_high' : 'roll');
      const direction = (params.get('order') || (sort === 'p_high' ? 'desc' : 'asc')).toLowerCase();
      const keyMap = { p_high: 'high', risk: 'risk_level', att: 'attendance_pct', quiz: 'quiz_avg' };
      const key = keyMap[sort] || sort;
      items.sort((a, b) => {
        let left = a[key];
        let right = b[key];
        if (sort === 'p_high') { left = a.probabilities.high; right = b.probabilities.high; }
        if (sort === 'risk') {
          const rank = { Low: 1, Medium: 2, High: 3 };
          left = rank[a.risk_level];
          right = rank[b.risk_level];
        }
        if (left === right) return 0;
        return (left < right ? -1 : 1) * (direction === 'desc' ? -1 : 1);
      });

      const total = items.length;
      const pageSize = Number(params.get('page_size') || 10);
      const page = Number(params.get('page') || 1);
      return { items: items.slice((page - 1) * pageSize, page * pageSize), total, page, page_size: pageSize, total_pages: Math.max(1, Math.ceil(total / pageSize)), semester };
    }

    const studentMatch = path.match(/^\/students\/([A-Za-z0-9_-]+)$/);
    if (studentMatch && method === 'GET') {
      const student = findStudentInPool(studentMatch[1]);
      if (!student) throw new Error('Student not found in the sample cohort.');
      return student;
    }

    const predictionMatch = path.match(/^\/predictions\/([A-Za-z0-9_-]+)$/);
    if (predictionMatch && method === 'GET') {
      const student = findStudentInPool(predictionMatch[1]);
      if (!student) throw new Error('Student not found in the sample cohort.');
      return { student_id: student.id, risk_level: student.risk_level, probabilities: student.probabilities, updated_at: student.updated_at, model_version: 'demo', low_confidence: false, is_estimate: true };
    }

    const explanationMatch = path.match(/^\/explanations\/([A-Za-z0-9_-]+)$/);
    if (explanationMatch) {
      const student = findStudentInPool(explanationMatch[1]);
      if (!student) throw new Error('Student not found in the sample cohort.');
      return window.MockData.getStudentExplanations(student);
    }

    const subjectMatch = path.match(/^\/analytics\/([A-Za-z0-9_-]+)\/subjects$/);
    if (subjectMatch) {
      const student = findStudentInPool(subjectMatch[1]);
      if (!student) throw new Error('Student not found in the sample cohort.');
      return window.MockData.getStudentSubjects(student);
    }

    const trendMatch = path.match(/^\/analytics\/([A-Za-z0-9_-]+)\/trends$/);
    if (trendMatch) {
      const student = findStudentInPool(trendMatch[1]);
      if (!student) throw new Error('Student not found in the sample cohort.');
      return window.MockData.getStudentTrends(student);
    }

    const recommendationMatch = path.match(/^\/recommendations\/([A-Za-z0-9_-]+)$/);
    if (recommendationMatch && method === 'GET') {
      const student = findStudentInPool(recommendationMatch[1]);
      if (!student) throw new Error('Student not found in the sample cohort.');
      return window.MockData.getStudentRecommendations(student).map((rec) => ({
        ...rec,
        assigned: demoRecommendationState.has(`${student.id}:${rec.id}`) ? demoRecommendationState.get(`${student.id}:${rec.id}`) : rec.assigned
      }));
    }

    const recommendationUpdate = path.match(/^\/recommendations\/([A-Za-z0-9_-]+)\/(\d+)$/);
    if (recommendationUpdate && method === 'PATCH') {
      const student = findStudentInPool(recommendationUpdate[1]);
      if (!student) throw new Error('Student not found in the sample cohort.');
      const rec = window.MockData.getStudentRecommendations(student).find((item) => item.id === Number(recommendationUpdate[2]));
      if (!rec) throw new Error('Recommendation not found.');
      demoRecommendationState.set(`${student.id}:${rec.id}`, Boolean(body.assigned));
      return { success: true, message: 'This assignment state is temporary and is not saved to the database.' };
    }

    if (path === '/simulator/what-if' && method === 'POST') return window.MockData.simulateWhatIf(body.student_id, body.overrides || {});

    if (path === '/interventions' && method === 'GET') {
      const studentId = params.get('student_id');
      return window.MockData.INTERVENTIONS.filter((item) => (!studentId || item.student_id === studentId) && (!params.get('semester') || item.semester === params.get('semester')));
    }
    if (path === '/interventions' && method === 'POST') {
      const student = findStudentInPool(body.student_id);
      if (!student) throw new Error('Choose a student from the sample cohort.');
      const item = { id: `DEMO-${Date.now()}`, student_id: student.id, student_name: student.name, division: student.division, semester: body.semester || semester, type: body.type, date: body.date, status: body.status || 'Planned', notes: body.notes || '', followups: [] };
      window.MockData.INTERVENTIONS.unshift(item);
      return { success: true, item };
    }
    const intPatch = path.match(/^\/interventions\/([A-Za-z0-9_-]+)$/);
    if (intPatch && method === 'PATCH') {
      const item = window.MockData.INTERVENTIONS.find((x) => String(x.id) === intPatch[1]);
      if (!item) throw new Error('Intervention not found.');
      if (body.status) item.status = body.status;
      if (body.notes !== undefined) item.notes = body.notes;
      return { success: true, item };
    }
    const intFollowup = path.match(/^\/interventions\/([A-Za-z0-9_-]+)\/followups$/);
    if (intFollowup && method === 'POST') {
      const item = window.MockData.INTERVENTIONS.find((x) => String(x.id) === intFollowup[1]);
      if (!item) throw new Error('Intervention not found.');
      if (body.status) item.status = body.status;
      item.followups = item.followups || [];
      item.followups.push({ id: Date.now(), status: item.status, note: body.note, created_by_name: 'Faculty member', created_at: new Date().toISOString().slice(0, 16).replace('T', ' ') });
      return { success: true, item };
    }

    if (path === '/subjects' && method === 'GET') {
      const subjects = semester === 'sem4' ? window.MockData.SUBJECTS_SEM4 : window.MockData.SUBJECTS_SEM5;
      return subjects.map((subject) => ({ code: subject.code, name: subject.name, short_name: subject.short, semester_code: semester, max_quiz: subject.maxQuiz, max_internal: subject.maxInternal }));
    }
    if (path === '/users' && method === 'GET') {
      return [
        { id: 1, username: 'teacher', full_name: 'Faculty member', role: 'TEACHER' },
        { id: 2, username: 'admin', full_name: 'Department administrator', role: 'ADMIN' }
      ];
    }
    if (path === '/health' && method === 'GET') return { status: 'demo', app: 'Student Risk XAI', model_loaded: false, model_version: null, db: 'not queried in demo mode' };

    if (['/attendance', '/assessments', '/assignments', '/imports'].includes(path) && method === 'POST') {
      const records = body.records || [];
      return { success: true, demo_only: true, message: 'No academic record was saved.', rows_total: records.length, rows_ok: records.length, rows_failed: 0, errors: [] };
    }

    throw new Error(`No sample response is defined for ${method} ${endpoint}.`);
  }

  function semesterParam() { return `semester=${encodeURIComponent(currentSemester())}`; }

  window.API = {
    request,
    login: (username, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }, true),
    demoLogin: (role) => handleDemo('/auth/login', { method: 'POST', body: JSON.stringify({ demo_role: role }) }),
    getHealth: () => request('/health'),
    getUsers: () => request('/users'),
    getClassSummary: (params = {}) => request(`/analytics/class-summary?${queryString({ semester: currentSemester(), ...params })}`),
    getStudents: (params = {}) => request(`/students?${queryString({ semester: currentSemester(), ...params })}`),
    getStudentById: (id) => request(`/students/${encodeURIComponent(id)}?${semesterParam()}`),
    getPrediction: (id) => request(`/predictions/${encodeURIComponent(id)}?${semesterParam()}`),
    getExplanation: (id) => request(`/explanations/${encodeURIComponent(id)}?${semesterParam()}`),
    getSubjects: (id) => request(`/analytics/${encodeURIComponent(id)}/subjects?${semesterParam()}`),
    getSubjectCatalog: () => request(`/subjects?${semesterParam()}`),
    getTrends: (id) => request(`/analytics/${encodeURIComponent(id)}/trends?${semesterParam()}`),
    getRecommendations: (id) => request(`/recommendations/${encodeURIComponent(id)}?${semesterParam()}`),
    updateRecommendation: (studentId, recId, assigned) => request(`/recommendations/${encodeURIComponent(studentId)}/${recId}`, { method: 'PATCH', body: JSON.stringify({ assigned }) }),
    simulateWhatIf: (studentId, overrides) => request('/simulator/what-if', { method: 'POST', body: JSON.stringify({ student_id: studentId, overrides }) }),
    getInterventions: (params = {}) => request(`/interventions?${queryString({ semester: currentSemester(), ...params })}`),
    createIntervention: (data) => request('/interventions', { method: 'POST', body: JSON.stringify({ semester: currentSemester(), ...data }) }),
    updateIntervention: (id, data) => request(`/interventions/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    addInterventionFollowup: (id, data) => request(`/interventions/${id}/followups`, { method: 'POST', body: JSON.stringify(data) }),
    postAttendance: (data) => request('/attendance', { method: 'POST', body: JSON.stringify(data) }),
    postAssessments: (data) => request('/assessments', { method: 'POST', body: JSON.stringify(data) }),
    postAssignments: (data) => request('/assignments', { method: 'POST', body: JSON.stringify(data) }),
    postImports: (data) => request('/imports', { method: 'POST', body: JSON.stringify({ semester: currentSemester(), ...data }) }),

    // Pre-Trained Logistic Regression v2 Endpoints (always live)
    getSystemHealth: () => request('/health', { method: 'GET' }, true),
    predictV2: (payload) => request('/predict', { method: 'POST', body: JSON.stringify(payload) }, true),
    predictBatchV2: (records) => request('/predict/batch', { method: 'POST', body: JSON.stringify({ records }) }, true)
  };
})(window);