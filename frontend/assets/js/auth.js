/**
 * Authentication and Role Guard Module
 */
(function(window) {
  'use strict';

  function isAuthenticated() {
    return Boolean(sessionStorage.getItem('access_token'));
  }

  function getUser() {
    return {
      token: sessionStorage.getItem('access_token'),
      role: sessionStorage.getItem('user_role') || 'TEACHER',
      name: sessionStorage.getItem('user_name') || 'Faculty Member',
      student_id: sessionStorage.getItem('student_id') || 'STU101'
    };
  }

  function setSession(authData) {
    sessionStorage.setItem('access_token', authData.access_token);
    sessionStorage.setItem('user_role', authData.role);
    sessionStorage.setItem('user_name', authData.name);
    if (authData.student_id) {
      sessionStorage.setItem('student_id', authData.student_id);
    } else {
      sessionStorage.removeItem('student_id');
    }
  }

  function logout() {
    sessionStorage.removeItem('access_token');
    sessionStorage.removeItem('user_role');
    sessionStorage.removeItem('user_name');
    sessionStorage.removeItem('student_id');
    window.location.href = '/index.html';
  }

  function guard() {
    const path = window.location.pathname;
    const isLoginPage = path.endsWith('index.html') || path === '/' || path.endsWith('/frontend/');

    if (!isAuthenticated()) {
      if (!isLoginPage) {
        window.location.href = '/index.html';
      }
      return;
    }

    if (isLoginPage && isAuthenticated()) {
      window.location.href = '/pages/dashboard.html';
      return;
    }

    const user = getUser();
    if (user.role === 'STUDENT') {
      if (path.includes('data-entry.html') || path.includes('interventions.html') || path.includes('students.html')) {
        window.location.href = `/pages/student-detail.html?id=${encodeURIComponent(user.student_id || 'STU101')}`;
      }
    }
  }

  window.Auth = {
    isAuthenticated,
    getUser,
    setSession,
    logout,
    guard
  };
})(window);