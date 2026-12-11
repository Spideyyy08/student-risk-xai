/**
 * Student Risk XAI application shell.
 * Compact horizontal navigation in the Dub tradition; role routes and auth unchanged.
 */
(function (window) {
  'use strict';

<<<<<<< HEAD
  const ICONS = {
    dashboard: '<svg class="nav-icon" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>',
    students: '<svg class="nav-icon" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    simulator: '<svg class="nav-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 3v18"/><path d="M3 12h18"/><path d="m18 15-6-6-6 6"/></svg>',
    predictor: '<svg class="nav-icon" viewBox="0 0 24 24"><path d="M12 2v4"/><path d="M12 18v4"/><path d="m4.93 4.93 2.83 2.83"/><path d="m16.24 16.24 2.83 2.83"/><path d="M2 12h4"/><path d="M18 12h4"/><circle cx="12" cy="12" r="4"/></svg>',
    interventions: '<svg class="nav-icon" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>',
    dataEntry: '<svg class="nav-icon" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
    logout: '<svg style="width:14px;height:14px;stroke:currentColor;fill:none;stroke-width:1.5" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
    menu: '<svg style="width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:2" viewBox="0 0 24 24"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>'
  };

  function initLayout() {
    if (window.Auth) {
      window.Auth.guard();
    }
=======
  const ICON_MENU = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true" focusable="false"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>';

  function roleLabel(role) {
    if (role === 'ADMIN') return 'Administrator';
    if (role === 'STUDENT') return 'Student';
    return 'Faculty';
  }

  function navigationFor(user) {
    if (user.role === 'STUDENT') {
      return [
        { id: 'dashboard', label: 'My Dashboard', href: '/pages/dashboard.html' },
        { id: 'myProfile', label: 'My Academic Profile', href: `/pages/student-detail.html?id=${encodeURIComponent(user.studentId)}` },
        { id: 'simulator', label: 'What-If Simulator', href: `/pages/what-if.html?student_id=${encodeURIComponent(user.studentId)}` }
      ];
    }
    if (user.role === 'ADMIN') {
      return [
        { id: 'dashboard', label: 'Department Overview', href: '/pages/dashboard.html' },
        { id: 'students', label: 'Students', href: '/pages/students.html' },
        { id: 'simulator', label: 'What-If Simulator', href: '/pages/what-if.html' },
        { id: 'interventions', label: 'Interventions', href: '/pages/interventions.html' },
        { id: 'dataEntry', label: 'Data Entry', href: '/pages/data-entry.html' }
      ];
    }
    return [
      { id: 'dashboard', label: 'Class Overview', href: '/pages/dashboard.html' },
      { id: 'students', label: 'Students', href: '/pages/students.html' },
      { id: 'simulator', label: 'What-If Simulator', href: '/pages/what-if.html' },
      { id: 'interventions', label: 'Interventions', href: '/pages/interventions.html' },
      { id: 'dataEntry', label: 'Data Entry', href: '/pages/data-entry.html' }
    ];
  }

  function isActive(item, path) {
    if (item.id === 'myProfile') return path.includes('student-detail.html');
    if (item.id === 'students') return path.includes('students.html');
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
>>>>>>> 30fe354d4d9d61e17c7478d8850ed92ce9151705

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

<<<<<<< HEAD
    let navItems = [];
    if (user.role === 'STUDENT') {
      navItems = [
        { id: 'dashboard', label: 'My Advisory Portal', href: '/pages/dashboard.html', icon: ICONS.dashboard },
        { id: 'myProfile', label: 'My Academic Profile', href: '/pages/student-detail.html?id=STU101', icon: ICONS.students },
        { id: 'simulator', label: 'What-If Remediation', href: '/pages/what-if.html?student_id=STU101', icon: ICONS.simulator },
        { id: 'predictor', label: 'Risk Predictor (v2)', href: '/pages/risk-predictor.html', icon: ICONS.predictor }
      ];
    } else if (user.role === 'ADMIN') {
      navItems = [
        { id: 'dashboard', label: 'Department Overview', href: '/pages/dashboard.html', icon: ICONS.dashboard },
        { id: 'students', label: 'Student Cohorts', href: '/pages/students.html', icon: ICONS.students },
        { id: 'simulator', label: 'What-If Policy Lab', href: '/pages/what-if.html', icon: ICONS.simulator },
        { id: 'predictor', label: 'Risk Predictor (v2)', href: '/pages/risk-predictor.html', icon: ICONS.predictor },
        { id: 'interventions', label: 'Faculty Interventions', href: '/pages/interventions.html', icon: ICONS.interventions },
        { id: 'dataEntry', label: 'Data & Model Ingestion', href: '/pages/data-entry.html', icon: ICONS.dataEntry }
      ];
    } else {
      navItems = [
        { id: 'dashboard', label: 'Class Overview', href: '/pages/dashboard.html', icon: ICONS.dashboard },
        { id: 'students', label: 'Students Directory', href: '/pages/students.html', icon: ICONS.students },
        { id: 'simulator', label: 'What-If Simulator', href: '/pages/what-if.html', icon: ICONS.simulator },
        { id: 'predictor', label: 'Risk Predictor (v2)', href: '/pages/risk-predictor.html', icon: ICONS.predictor },
        { id: 'interventions', label: 'Interventions Log', href: '/pages/interventions.html', icon: ICONS.interventions },
        { id: 'dataEntry', label: 'Data Entry', href: '/pages/data-entry.html', icon: ICONS.dataEntry }
      ];
    }

    let navListHtml = '';
    navItems.forEach(item => {
      const isActive =
        path === item.href ||
        (item.id === 'students' && path.includes('students.html')) ||
        (item.id === 'myProfile' && path.includes('student-detail.html')) ||
        (item.id === 'predictor' && path.includes('risk-predictor.html'));
      navListHtml += `
        <li class="nav-item">
          <a href="${item.href}" class="nav-link ${isActive ? 'active' : ''}" data-nav-id="${item.id}">
            ${item.icon}
            <span>${item.label}</span>
          </a>
        </li>
      `;
    });

    let roleBadgeText = user.role;
    if (user.role === 'ADMIN') roleBadgeText = 'HOD / ADMIN';
    else if (user.role === 'TEACHER') roleBadgeText = 'FACULTY';
    else if (user.role === 'STUDENT') roleBadgeText = 'STUDENT';

    const sidebarHtml = `
      <aside class="app-sidebar" id="appSidebar">
        <div class="sidebar-header">
          <img src="/assets/img/logo.svg" alt="VIT Logo" class="sidebar-logo" />
          <div class="sidebar-brand">
            <span class="sidebar-brand-title">VIT Pune</span>
            <span class="sidebar-brand-sub">Computer Engineering</span>
=======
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
>>>>>>> 30fe354d4d9d61e17c7478d8850ed92ce9151705
          </div>
        </div>
      </header>
    `;

    const existingContent = document.body.innerHTML;
    const provenance = user.mode === 'demo'
      ? '<p class="provenance-note" role="note">DEMO DATA — NOT REAL RESEARCH RESULTS</p>'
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