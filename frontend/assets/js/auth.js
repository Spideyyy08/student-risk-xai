/**
 * Student Risk XAI
 * Authentication and Role Guard Module
 */
(function (window) {
  'use strict';

  const KEYS = ['access_token', 'user_role', 'user_name', 'student_id', 'app_mode'];

  function isAuthenticated() {
    const token = sessionStorage.getItem('access_token');
    const role = sessionStorage.getItem('user_role');
    return Boolean(token && role);
  }

  function getUser() {
    const studentId = sessionStorage.getItem('student_id') || '';
    return {
      token: sessionStorage.getItem('access_token') || '',
      role: (sessionStorage.getItem('user_role') || '').toUpperCase(),
      name: sessionStorage.getItem('user_name') || '',
      student_id: studentId,
      studentId: studentId,
      mode: sessionStorage.getItem('app_mode') || 'live'
    };
  }

  function setSession(authData, mode = 'live') {
    KEYS.forEach((key) => sessionStorage.removeItem(key));
    sessionStorage.setItem('access_token', authData.access_token);
    sessionStorage.setItem('user_role', String(authData.role || '').toUpperCase());
    sessionStorage.setItem('user_name', authData.name || '');
    if (authData.student_id || authData.studentId) {
      sessionStorage.setItem('student_id', authData.student_id || authData.studentId);
    }
    sessionStorage.setItem('app_mode', mode);
  }

  function logout() {
    KEYS.forEach((key) => sessionStorage.removeItem(key));
    window.location.href = '/index.html';
  }

  function guard() {
    const path = window.location.pathname;
    const isLogin = path.endsWith('index.html') || path === '/' || path.endsWith('/frontend/');

    if (!isAuthenticated()) {
      if (!isLogin) window.location.replace('/index.html');
      return;
    }

    if (isLogin) {
      window.location.replace('/pages/dashboard.html');
      return;
    }

    const user = getUser();

    // Admin has ONLY the Admin Dashboard
    if (user.role === 'ADMIN') {
      if (!path.includes('dashboard.html')) {
        window.location.replace('/pages/dashboard.html');
      }
      return;
    }

    // Student cannot access Risk Predictor or staff pages, and is locked to own studentId
    if (user.role === 'STUDENT') {
      if (
        path.includes('data-entry.html') ||
        path.includes('interventions.html') ||
        path.includes('students.html') ||
        path.includes('risk-predictor.html')
      ) {
        window.location.replace('/pages/dashboard.html');
        return;
      }

      if (path.includes('student-detail.html') && user.studentId) {
        const requestedId = new URLSearchParams(window.location.search).get('id');
        if (requestedId && requestedId !== user.studentId) {
          window.location.replace(`/pages/student-detail.html?id=${encodeURIComponent(user.studentId)}`);
        }
      }
    }
  }

  window.Auth = { isAuthenticated, getUser, setSession, logout, guard };
})(window);