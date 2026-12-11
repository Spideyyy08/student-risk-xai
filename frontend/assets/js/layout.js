/**
 * Student Risk XAI application shell.
 */
(function (window) {
  'use strict';

  const ICON_MENU = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true" focusable="false"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>';

  function roleLabel(role) {
    if (role === 'ADMIN') return 'Administrator';
    if (role === 'STUDENT') return 'Student';
    return 'Faculty';
  }

  function navigationFor(user) {
    const sid = encodeURIComponent(user.studentId || 'STU101');
    if (user.role === 'STUDENT') {
      return [
        { id: 'dashboard', label: 'My Dashboard', href: '/pages/dashboard.html' },
        { id: 'myProfile', label: 'My Academic Profile', href: `/pages/student-detail.html?id=${sid}` },
        { id: 'simulator', label: 'What-If Simulator', href: `/pages/what-if.html?student_id=${sid}` },
        { id: 'predictor', label: 'Risk Predictor (v2)', href: '/pages/risk-predictor.html' }
      ];
    }
    if (user.role === 'ADMIN') {
      return [
        { id: 'dashboard', label: 'Department Overview', href: '/pages/dashboard.html' },
        { id: 'students', label: 'Students', href: '/pages/students.html' },
        { id: 'simulator', label: 'What-If Simulator', href: '/pages/what-if.html' },
        { id: 'predictor', label: 'Risk Predictor (v2)', href: '/pages/risk-predictor.html' },
        { id: 'interventions', label: 'Interventions', href: '/pages/interventions.html' },
        { id: 'dataEntry', label: 'Data Entry', href: '/pages/data-entry.html' }
      ];
    }
    return [
      { id: 'dashboard', label: 'Class Overview', href: '/pages/dashboard.html' },
      { id: 'students', label: 'Students', href: '/pages/students.html' },
      { id: 'simulator', label: 'What-If Simulator', href: '/pages/what-if.html' },
      { id: 'predictor', label: 'Risk Predictor (v2)', href: '/pages/risk-predictor.html' },
      { id: 'interventions', label: 'Interventions', href: '/pages/interventions.html' },
      { id: 'dataEntry', label: 'Data Entry', href: '/pages/data-entry.html' }
    ];
  }

  function isActive(item, path) {
    if (item.id === 'myProfile') return path.includes('student-detail.html');
    if (item.id === 'students') return path.includes('students.html');
    if (item.id === 'predictor') return path.includes('risk-predictor.html');
    return path.includes(new URL(item.href, window.location.origin).pathname);
  }

  function pageTitleFor(baseTitle, user, path) {
    if (path.includes('dashboard.html')) {
      if (user.role === 'STUDENT') return 'My Dashboard';
      if (user.role === 'ADMIN') return 'Department Overview';
      return 'Class Overview';
    }
    if (path.includes('student-detail.html')) {
      return user.role === 'STUDENT' ? 'My Academic Profile' : 'Student Academic Profile';
    }
    return baseTitle;
  }

  function initLayout() {
    if (window.Auth) window.Auth.guard();

    const path = window.location.pathname;
    const isLoginPage = path.endsWith('index.html') || path === '/' || path.endsWith('/frontend/');
    if (isLoginPage) return;

    const user = window.Auth ? window.Auth.getUser() : { name: 'Faculty member', role: 'TEACHER', mode: 'live' };
    const pageTitle = pageTitleFor(document.body.dataset.pageTitle || 'Academic overview', user, path);
    document.title = `${pageTitle} | Student Risk XAI`;
    const navItems = navigationFor(user);
    const navHtml = navItems.map((item) => `
      <a href="${item.href}" class="nav-link ${isActive(item, path) ? 'active' : ''}" ${isActive(item, path) ? 'aria-current="page"' : ''} data-nav-id="${item.id}">${window.Utils.escapeHtml(item.label)}</a>
    `).join('');

    const headerHtml = `
      <header class="app-header">
        <div class="app-header-inner">
          <button type="button" class="mobile-menu-btn" id="mobileMenuBtn" aria-label="Open navigation" aria-controls="appNav" aria-expanded="false">${ICON_MENU}</button>
          <nav class="app-nav" id="appNav" aria-label="Main navigation">${navHtml}</nav>
          <div class="header-right">
            <label for="semSelect" class="sr-only">Academic semester</label>
            <select id="semSelect" class="semester-select" aria-label="Academic semester">
              <option value="sem5" data-long="Sem 5 (AY 2026-27)" data-short="Sem 5">Sem 5 (AY 2026-27)</option>
              <option value="sem4" data-long="Sem 4 (AY 2025-26)" data-short="Sem 4">Sem 4 (AY 2025-26)</option>
            </select>
            <div class="account-menu">
              <div class="account-copy">
                <span class="account-name">${window.Utils.escapeHtml(user.name)}</span>
                <span class="account-role">${roleLabel(user.role)}</span>
              </div>
              <button type="button" class="btn-signout" id="btnLogout">Sign out</button>
            </div>
          </div>
        </div>
      </header>
    `;

    const existingContent = document.body.innerHTML;
    const provenance = user.mode === 'demo'
      ? '<p class="provenance-note" role="note">DEMO DATA \u2014 NOT REAL RESEARCH RESULTS</p>'
      : '';

    document.body.innerHTML = `
      <div class="app-shell">
        ${headerHtml}
        <main class="app-content" id="mainContent">
          <div class="app-content-inner">
            <header class="page-header">
              <div class="page-header-copy">
                <h1 class="page-title">${window.Utils.escapeHtml(pageTitle)}</h1>
                ${provenance}
              </div>
              <div class="page-header-actions" id="pageHeaderActions"></div>
            </header>
            ${existingContent}
          </div>
        </main>
      </div>
    `;

    const btnLogout = document.getElementById('btnLogout');
    if (btnLogout) {
      btnLogout.addEventListener('click', () => {
        if (window.Auth) window.Auth.logout();
      });
    }

    const semSelect = document.getElementById('semSelect');
    if (semSelect) {
      const activeSem = sessionStorage.getItem('academic_semester') || 'sem5';
      semSelect.value = activeSem;
      const syncSemesterLabels = () => {
        const short = window.innerWidth <= 640;
        semSelect.querySelectorAll('option').forEach((option) => {
          option.textContent = short ? option.dataset.short : option.dataset.long;
        });
      };
      syncSemesterLabels();
      window.addEventListener('resize', syncSemesterLabels);
      semSelect.addEventListener('change', (event) => {
        sessionStorage.setItem('academic_semester', event.target.value);
        window.dispatchEvent(new CustomEvent('academicSemesterChanged', { detail: { semester: event.target.value } }));
      });
    }

    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const appNav = document.getElementById('appNav');
    if (mobileMenuBtn && appNav) {
      const closeNav = () => {
        appNav.classList.remove('open');
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
        mobileMenuBtn.setAttribute('aria-label', 'Open navigation');
      };
      mobileMenuBtn.addEventListener('click', () => {
        const isOpen = appNav.classList.toggle('open');
        mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
        mobileMenuBtn.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
      });
      appNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeNav));
      document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeNav(); });
      document.addEventListener('click', (event) => {
        if (!appNav.contains(event.target) && !mobileMenuBtn.contains(event.target)) closeNav();
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLayout);
  } else {
    initLayout();
  }
})(window);