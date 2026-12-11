<<<<<<< HEAD
/**
 * Authentication and Role Guard Module
 */
(function(window) {
=======
/** Session helpers and frontend route guard. API permissions remain authoritative. */
(function (window) {
>>>>>>> 30fe354d4d9d61e17c7478d8850ed92ce9151705
  'use strict';

  const KEYS = ['access_token', 'user_role', 'user_name', 'student_id', 'app_mode'];

  function isAuthenticated() {
    return Boolean(sessionStorage.getItem('access_token'));
  }

  function getUser() {
    return {
      token: sessionStorage.getItem('access_token'),
      role: sessionStorage.getItem('user_role') || 'TEACHER',
<<<<<<< HEAD
      name: sessionStorage.getItem('user_name') || 'Faculty Member',
      student_id: sessionStorage.getItem('student_id') || 'STU101'
=======
      name: sessionStorage.getItem('user_name') || 'Faculty member',
      studentId: sessionStorage.getItem('student_id') || '',
      mode: sessionStorage.getItem('app_mode') || 'live'
>>>>>>> 30fe354d4d9d61e17c7478d8850ed92ce9151705
    };
  }

  function setSession(authData, mode = 'live') {
    KEYS.forEach((key) => sessionStorage.removeItem(key));
    sessionStorage.setItem('access_token', authData.access_token);
    sessionStorage.setItem('user_role', authData.role);
    sessionStorage.setItem('user_name', authData.name);
<<<<<<< HEAD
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
=======
    sessionStorage.setItem('student_id', authData.student_id || '');
    sessionStorage.setItem('app_mode', mode);
  }

  function logout() {
    KEYS.forEach((key) => sessionStorage.removeItem(key));
>>>>>>> 30fe354d4d9d61e17c7478d8850ed92ce9151705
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
    if (user.role === 'STUDENT') {
      const studentId = encodeURIComponent(user.studentId);
      if (path.includes('data-entry.html') || path.includes('interventions.html') || path.includes('students.html')) {
<<<<<<< HEAD
        window.location.href = `/pages/student-detail.html?id=${encodeURIComponent(user.student_id || 'STU101')}`;
=======
        window.location.replace(`/pages/student-detail.html?id=${studentId}`);
>>>>>>> 30fe354d4d9d61e17c7478d8850ed92ce9151705
      }
    }
  }

<<<<<<< HEAD
  window.Auth = {
    isAuthenticated,
    getUser,
    setSession,
    logout,
    guard
  };
})(window);
=======
  window.Auth = { isAuthenticated, getUser, setSession, logout, guard };
})(window);
>>>>>>> 30fe354d4d9d61e17c7478d8850ed92ce9151705
