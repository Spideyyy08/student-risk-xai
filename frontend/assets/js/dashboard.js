/**
 * Dynamic Dashboard Controller
 */
(function() {
  'use strict';

  let currentDivision = 'ALL';
  let chartAsPercentage = false;
  let shapOnlyDrivers = false;
  let cachedSummary = null;

  async function loadDashboard() {
    const user = window.Auth ? window.Auth.getUser() : { role: 'TEACHER' };
    const semester = sessionStorage.getItem('academic_semester') || 'sem5';
    const dataQualityNotice = document.getElementById('dashboardDataQualityNotice');
    if (dataQualityNotice) dataQualityNotice.hidden = user.mode === 'demo';

    if (user.role === 'STUDENT') {
      await renderStudentPortal(user, semester);
      return;
    }

    document.getElementById('facultyDashboardContainer').style.display = 'block';
    document.getElementById('studentPortalContainer').style.display = 'none';

    const adminBanner = document.getElementById('adminOverviewBanner');
    if (adminBanner) {
      if (user.role === 'ADMIN') {
        adminBanner.hidden = false;
        adminBanner.style.display = 'flex';
        adminBanner.className = 'admin-overview-banner';
        adminBanner.innerHTML = `
          <div>
<<<<<<< HEAD
            <div class="admin-banner-title">Department Administrative Overview &mdash; Computer Engineering</div>
            <div class="admin-banner-sub">HOD Control View &bull; 2 Divisions Active (SEDA-A &amp; SEDA-B) &bull; Live Cohort Analytics</div>
=======
            <div class="admin-banner-title">Department Administrative Overview — Computer Engineering</div>
            <div class="admin-banner-sub">Department overview · current cohort and available system status</div>
>>>>>>> 30fe354d4d9d61e17c7478d8850ed92ce9151705
          </div>
          <div class="admin-banner-actions">
            <div class="admin-system-state" id="adminSystemState" role="status">Checking available system information…</div>
            <button type="button" class="btn-admin-export" id="btnExportDeptReport">Export cohort CSV</button>
          </div>
        `;
<<<<<<< HEAD
        const exportBtn = document.getElementById('btnExportDeptReport');
        if (exportBtn) exportBtn.addEventListener('click', downloadDeptCsvReport);
=======
        document.getElementById('btnExportDeptReport').addEventListener('click', downloadDeptCsvReport);
        loadAdminSystemState();
>>>>>>> 30fe354d4d9d61e17c7478d8850ed92ce9151705
      } else {
        adminBanner.hidden = true;
        adminBanner.style.display = 'none';
      }
    }

    const summaryError = document.getElementById('dashboardSummaryError');
    try {
<<<<<<< HEAD
      const summary = await window.API.getClassSummary({
        division: currentDivision,
        semester: semester
      });
=======
      const summary = await window.API.getClassSummary({ division: currentDivision, semester });
>>>>>>> 30fe354d4d9d61e17c7478d8850ed92ce9151705
      cachedSummary = summary;
      if (summaryError) summaryError.hidden = true;
      renderSummaryStrip(summary);
      renderCharts(summary);
    } catch (err) {
      console.error('Failed to load cohort summary:', err);
      if (summaryError) {
        summaryError.textContent = `Cohort summary unavailable: ${err.message || 'Request failed.'}`;
        summaryError.hidden = false;
      }
      ['totalStudentsCount', 'highRiskCount', 'mediumRiskCount', 'lowRiskCount'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.textContent = '—';
      });
      ['highRiskPct', 'mediumRiskPct', 'lowRiskPct'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.textContent = '';
      });
      document.querySelectorAll('.chart-card-body').forEach((region) => {
        const canvas = region.querySelector('canvas');
        if (canvas) canvas.hidden = true;
        const state = document.createElement('div');
        state.className = 'data-state chart-error';
        state.setAttribute('role', 'alert');
        state.textContent = 'Chart data is unavailable.';
        region.appendChild(state);
      });
    }

<<<<<<< HEAD
      const highRiskData = await window.API.getStudents({
        risk: 'HIGH',
        division: currentDivision,
        semester: semester,
        page: 1,
        page_size: 8
      });
      renderAttentionTable(highRiskData.items || []);

      const interventions = await window.API.getInterventions({ semester });
      let filteredInts = interventions || [];
      if (currentDivision !== 'ALL') {
        filteredInts = filteredInts.filter(i => i.division === currentDivision);
      }
=======
    try {
      const highRiskData = await window.API.getStudents({
        risk: 'HIGH', division: currentDivision, semester, page: 1, page_size: 8
      });
      renderAttentionTable(highRiskData.items ? highRiskData.items.slice(0, 8) : []);
    } catch (err) {
      console.error('Failed to load high-risk students:', err);
      const attention = document.getElementById('attentionTableBody');
      if (attention) attention.innerHTML = `<tr><td colspan="7" class="state-error" role="alert">${window.Utils.escapeHtml(err.message || 'Student records could not be loaded.')}</td></tr>`;
    }

    try {
      const interventions = await window.API.getInterventions();
      let filteredInts = interventions.filter(i => (semester === 'sem4' ? i.semester === 'sem4' : i.semester !== 'sem4'));
      if (currentDivision !== 'ALL') filteredInts = filteredInts.filter(i => i.division === currentDivision);
>>>>>>> 30fe354d4d9d61e17c7478d8850ed92ce9151705
      renderInterventionsList(filteredInts.slice(0, 5));
    } catch (err) {
      console.error('Failed to load interventions:', err);
      const feed = document.getElementById('recentInterventionsList');
      if (feed) feed.innerHTML = `<li class="state-error" role="alert">${window.Utils.escapeHtml(err.message || 'Interventions could not be loaded.')}</li>`;
    }
  }

  async function loadAdminSystemState() {
    const state = document.getElementById('adminSystemState');
    if (!state) return;
    if (window.Auth.getUser().mode === 'demo') {
      state.textContent = 'System status was not queried.';
      return;
    }
    try {
      const [health, users] = await Promise.all([window.API.getHealth(), window.API.getUsers()]);
      const teacherCount = users.filter((user) => user.role === 'TEACHER').length;
      const modelState = health.model_loaded ? `loaded (${health.model_version || 'version unavailable'})` : 'not loaded';
      state.textContent = `API ${health.status}; database ${health.db || 'status unavailable'}; model ${modelState}; ${teacherCount} teacher accounts.`;
    } catch (error) {
      state.textContent = `System information is unavailable: ${error.message}`;
      state.setAttribute('role', 'alert');
    }
  }

  function renderSummaryStrip(summary) {
    document.getElementById('totalStudentsCount').textContent = summary.total;
    document.getElementById('totalStudentsSub').textContent = currentDivision === 'ALL' ? 'selected cohort' : `in ${currentDivision}`;
    document.getElementById('highRiskCount').textContent = summary.high;
    document.getElementById('highRiskPct').textContent = `(${summary.high_pct}%)`;
    document.getElementById('mediumRiskCount').textContent = summary.medium;
    document.getElementById('mediumRiskPct').textContent = `(${summary.medium_pct}%)`;
    document.getElementById('lowRiskCount').textContent = summary.low;
    document.getElementById('lowRiskPct').textContent = `(${summary.low_pct}%)`;

    const scopeLabel = document.getElementById('cohortScopeLabel');
    if (scopeLabel) {
      scopeLabel.textContent = currentDivision === 'ALL'
        ? `${summary.total} students with a current prediction`
        : `${summary.total} students with a current prediction in ${currentDivision}`;
    }

    const viewAllBtn = document.getElementById('btnViewAllFiltered');
    if (viewAllBtn) {
      viewAllBtn.href = `/pages/students.html?risk=HIGH&division=${encodeURIComponent(currentDivision)}`;
    }
  }

  function renderCharts(summary) {
    if (!window.Charts) return;
    document.querySelectorAll('.chart-card-body').forEach((region) => {
      region.querySelector('.chart-error')?.remove();
      const canvas = region.querySelector('canvas');
      if (canvas) canvas.hidden = false;
    });

    if (!summary.total) {
      document.querySelectorAll('.chart-card-body').forEach((region) => {
        const canvas = region.querySelector('canvas');
        if (canvas) canvas.hidden = true;
        const state = document.createElement('div');
        state.className = 'data-state chart-error';
        state.setAttribute('role', 'status');
        state.textContent = 'No current prediction data for this selection.';
        region.appendChild(state);
      });
      return;
    }

    let divisionsData = summary.by_division || [];
    if (currentDivision !== 'ALL') {
      divisionsData = divisionsData.filter(d => d.division === currentDivision);
    }
    window.Charts.renderStackedDivisionChart('divisionStackedCanvas', divisionsData, chartAsPercentage);

    let factors = summary.top_factors || [];
    if (shapOnlyDrivers) {
      factors = factors.filter(f => f.direction === 'risk_raising');
    }
    window.Charts.renderClassShapChart('classShapCanvas', factors);
  }

  function renderAttentionTable(students) {
    const tbody = document.getElementById('attentionTableBody');
    if (!tbody) return;

    if (!students || students.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="state-empty">No high-risk students found in ${currentDivision === 'ALL' ? 'the selected cohort' : 'Division ' + currentDivision}.</td></tr>`;
      return;
    }

    tbody.innerHTML = students.map(st => `
      <tr>
        <td><strong>${window.Utils.escapeHtml(st.name)}</strong></td>
        <td class="col-num">${window.Utils.escapeHtml(st.roll)}</td>
        <td><span class="div-tag">${window.Utils.escapeHtml(st.division)}</span></td>
        <td>${window.Utils.renderRiskBadge(st.risk_level)}</td>
        <td class="col-num" style="${st.attendance_pct < 65 ? 'color: var(--risk-high); font-weight: 700;' : ''}">${st.attendance_pct}%</td>
        <td><span class="text-muted" style="font-size: 12.5px;">${window.Utils.escapeHtml(st.key_factor || 'Continuous evaluation deficit')}</span></td>
        <td>
          <a href="/pages/student-detail.html?id=${encodeURIComponent(st.id)}" class="btn btn-secondary btn-sm">View Profile</a>
        </td>
      </tr>
    `).join('');
  }

  function renderInterventionsList(items) {
    const list = document.getElementById('recentInterventionsList');
    if (!list) return;

    if (!items || items.length === 0) {
      list.innerHTML = '<li class="state-empty">No interventions logged for this selection.</li>';
      return;
    }

    list.innerHTML = items.map(item => `
      <li class="intervention-feed-item">
        <div class="feed-item-top">
          <span class="feed-student-name">${window.Utils.escapeHtml(item.student_name)}</span>
          ${window.Utils.renderStatusBadge(item.status)}
        </div>
        <div class="feed-item-action">
          <strong>${window.Utils.escapeHtml(item.type)}:</strong> ${window.Utils.escapeHtml(item.notes)}
        </div>
        <div class="feed-item-meta">
          <span>${window.Utils.formatDate(item.date)}</span>
          <span>&bull;</span>
          <span>Div ${window.Utils.escapeHtml(item.division)}</span>
        </div>
      </li>
    `).join('');
  }

  async function renderStudentPortal(user, semester) {
    document.getElementById('facultyDashboardContainer').style.display = 'none';
    const container = document.getElementById('studentPortalContainer');
    container.hidden = false;
    container.style.display = 'block';
<<<<<<< HEAD
    container.innerHTML = '<div class="state-loading">Loading your academic risk profile...</div>';

    const studentId = user.student_id || 'STU101';
    try {
      const [student, exp, recs] = await Promise.all([
        window.API.getStudentById(studentId, semester),
        window.API.getExplanation(studentId, semester),
        window.API.getRecommendations(studentId, semester)
      ]);

      container.innerHTML = `
        <div class="student-portal-banner">
          <div>
            <div class="student-portal-title">Welcome, ${window.Utils.escapeHtml(student.name)} (${window.Utils.escapeHtml(student.roll)})</div>
            <div class="student-portal-meta">Division ${window.Utils.escapeHtml(student.division)} &bull; ${window.Utils.escapeHtml(student.semester)} &bull; Academic Performance Health Check</div>
          </div>
          <div style="display: flex; align-items: center; gap: 12px;">
            ${window.Utils.renderRiskBadge(student.risk_level)}
            <a href="/pages/what-if.html?student_id=${encodeURIComponent(student.id)}" class="btn btn-primary btn-sm">Launch What-If Simulator</a>
          </div>
        </div>

        <div class="grid-7-5">
          <section class="card">
            <div class="card-header">
              <h2 class="card-title">My Personalized Learning Recovery Plan</h2>
            </div>
            <div class="card-body">
              ${(recs && recs.length > 0) ? recs.map(rec => `
                <div class="rec-card">
                  <div class="rec-main">
                    <div class="rec-header">
                      ${window.Utils.renderPriorityBadge(rec.priority)}
                      <span class="rec-subject">&bull; ${window.Utils.escapeHtml(rec.subject || 'Academic Support')}</span>
                    </div>
                    <div class="rec-action">${window.Utils.escapeHtml(rec.action)}</div>
                    <div class="rec-reason">${window.Utils.escapeHtml(rec.reason)}</div>
                  </div>
                </div>
              `).join('') : '<div class="state-empty">No recommendations generated yet.</div>'}
            </div>
          </section>

          <section class="card">
            <div class="card-header">
              <h2 class="card-title">My Academic Metrics Summary</h2>
            </div>
            <div class="card-body">
              <dl class="indicator-dl">
                <dt>Attendance</dt>
                <dd style="${student.attendance_pct < 65 ? 'color: var(--risk-high);' : ''}">${student.attendance_pct}%</dd>
                <dt>Continuous Quiz Average</dt>
                <dd>${student.quiz_avg}/100</dd>
                <dt>Assignment Completion</dt>
                <dd>${student.assignment_pct}%</dd>
                <dt>Mid-Sem Internal Marks</dt>
                <dd>${student.internal_marks}/30</dd>
                <dt>Active Backlogs</dt>
                <dd>${student.backlogs} course(s)</dd>
              </dl>
            </div>
          </section>
        </div>

        <section class="card" style="margin-top: 20px;">
          <div class="card-header">
            <div>
              <h2 class="card-title">Why this risk prediction (Model SHAP Analysis)</h2>
              <div class="card-subtitle">Personal feature contributions explaining the model's prediction</div>
            </div>
          </div>
          <div class="card-body">
            <div class="shap-list">
              ${(exp.factors || []).map(f => {
                const isRaising = Number(f.shap) >= 0;
                const sign = isRaising ? '+' : '';
                const barWidth = Math.min(100, Math.round(Math.abs(Number(f.shap)) * 200));
                return `
                  <div class="shap-item">
                    <div class="shap-header">
                      <span class="shap-feature">${window.Utils.escapeHtml(f.label)}: <strong class="mono">${window.Utils.escapeHtml(f.value)}</strong></span>
                      <span class="shap-contribution-text ${isRaising ? 'positive' : 'negative'}">
                        ${sign}${Number(f.shap).toFixed(3)} impact
                      </span>
                    </div>
                    <div class="shap-visual">
                      <div class="shap-axis"></div>
                      <div class="shap-bar-container">
                        <div class="shap-bar-side-left">
                          ${!isRaising ? `<div class="shap-bar-negative" style="width: ${barWidth}%;"></div>` : ''}
                        </div>
                        <div class="shap-bar-side-right">
                          ${isRaising ? `<div class="shap-bar-positive" style="width: ${barWidth}%;"></div>` : ''}
                        </div>
                      </div>
                    </div>
                    <small class="text-muted">${window.Utils.escapeHtml(f.detail)}</small>
                  </div>
                `;
              }).join('')}
            </div>
            <p class="footnote" style="margin-top: 12px;">This analysis highlights the primary academic indicators driving your risk category to help you focus remediation efforts.</p>
          </div>
        </section>
      `;
    } catch (err) {
      container.innerHTML = `<div class="state-error">${window.Utils.escapeHtml(err.message || 'Unable to load student portal.')}</div>`;
    }
  }

  async function downloadDeptCsvReport() {
    const sem = sessionStorage.getItem('academic_semester') || 'sem5';
    try {
      const res = await window.API.getStudents({ semester: sem, division: currentDivision, page: 1, page_size: 200 });
      const students = res.items || [];
      let csv = 'Roll_No,Student_Name,Division,Semester,Risk_Level,Attendance_Pct,Quiz_Average,Assignment_Pct,Internal_Marks,Backlogs\n';
      students.forEach(s => {
        csv += `${s.roll},"${s.name}",${s.division},"${s.semester}",${s.risk_level},${s.attendance_pct},${s.quiz_avg},${s.assignment_pct},${s.internal_marks},${s.backlogs}\n`;
      });
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `vit_department_risk_audit_${sem}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.message || 'Failed to export department audit.');
    }
=======
    if (!user.studentId) {
      container.innerHTML = '<div class="data-state" role="alert">This account is not linked to a student record. Contact the department administrator.</div>';
      return;
    }

    container.innerHTML = '<div class="data-state" role="status">Loading your academic record…</div>';
    try {
      const [student, explanation, recommendations, interventions] = await Promise.all([
        window.API.getStudentById(user.studentId),
        window.API.getExplanation(user.studentId),
        window.API.getRecommendations(user.studentId),
        window.API.getInterventions({ student_id: user.studentId, semester })
      ]);
      const factors = explanation.factors || [];
      const supportRecords = interventions.filter((item) => item.semester === semester);
      const probs = student.probabilities || {};
      container.innerHTML = `
        <div class="student-portal-banner">
          <div>
            <div class="student-portal-title">${window.Utils.escapeHtml(student.name)} <span class="mono">${window.Utils.escapeHtml(student.roll)}</span></div>
            <div class="student-portal-meta">Division ${window.Utils.escapeHtml(student.division)} · ${window.Utils.escapeHtml(student.semester)}</div>
          </div>
          <div class="student-portal-actions">
            ${window.Utils.renderRiskBadge(student.risk_level)}
            <a href="/pages/what-if.html?student_id=${encodeURIComponent(student.id)}" class="btn btn-primary">Open what-if simulator</a>
          </div>
        </div>

        ${user.mode === 'live' ? '<p class="footnote" role="note">Some returned academic indicators may use backend defaults when source records are missing.</p>' : ''}

        <section class="student-risk-summary" aria-labelledby="studentRiskTitle">
          <div><h2 id="studentRiskTitle">Current academic risk</h2><p>Model-estimated probabilities for the latest available record.</p></div>
          <div class="student-probabilities">
            <span>Low <strong class="mono">${Math.round((probs.low || 0) * 100)}%</strong></span>
            <span>Medium <strong class="mono">${Math.round((probs.medium || 0) * 100)}%</strong></span>
            <span>High <strong class="mono">${Math.round((probs.high || 0) * 100)}%</strong></span>
          </div>
        </section>

        <div class="student-dashboard-grid">
          <section class="card">
            <div class="card-header"><h2 class="card-title">Academic indicators</h2></div>
            <div class="card-body"><dl class="indicator-dl">
              <dt>Attendance</dt><dd>${student.attendance_pct}%</dd>
              <dt>Quiz average</dt><dd>${student.quiz_avg}/100</dd>
              <dt>Assignment completion</dt><dd>${student.assignment_pct}%</dd>
              <dt>Mid-semester marks</dt><dd>${student.internal_marks}/30</dd>
              <dt>Practical marks</dt><dd>${student.practical_marks}/30</dd>
              <dt>Active backlogs</dt><dd>${student.backlogs}</dd>
            </dl><a class="text-link" href="/pages/student-detail.html?id=${encodeURIComponent(student.id)}">Review academic profile</a></div>
          </section>

          <section class="card">
            <div class="card-header"><h2 class="card-title">Recommendations</h2></div>
            <div class="card-body">
              ${recommendations.length ? recommendations.map((rec) => `
                <article class="rec-card"><div class="rec-main">
                  <div class="rec-header">${window.Utils.renderPriorityBadge(rec.priority)} <span class="rec-subject">${window.Utils.escapeHtml(rec.subject || 'General')}</span></div>
                  <div class="rec-action">${window.Utils.escapeHtml(rec.action)}</div>
                  <div class="rec-reason">${window.Utils.escapeHtml(rec.reason)}</div>
                </div></article>`).join('') : '<p class="state-empty">No recommendations are available for this semester.</p>'}
            </div>
          </section>
        </div>

        <section class="card student-shap-section" aria-labelledby="studentShapTitle">
          <div class="card-header"><div><h2 class="card-title" id="studentShapTitle">Model contribution factors</h2><p class="card-subtitle">SHAP describes model contributions, not causes.</p></div></div>
          <div class="card-body"><div class="shap-list">
            ${factors.length ? factors.map((factor) => {
              const positive = Number(factor.shap) >= 0;
              const width = Math.min(100, Math.abs(Number(factor.shap)) * 200);
              return `<div class="shap-item"><div class="shap-header"><span class="shap-feature">${window.Utils.escapeHtml(factor.label)}</span><span class="mono">${window.Utils.escapeHtml(factor.value)}</span></div><div class="shap-visual"><div class="shap-axis"></div><div class="shap-bar-container"><div class="shap-bar-side-left">${!positive ? `<div class="shap-bar-negative" style="width:${width}%"></div>` : ''}</div><div class="shap-bar-side-right">${positive ? `<div class="shap-bar-positive" style="width:${width}%"></div>` : ''}</div></div><span class="shap-contribution-text ${positive ? 'positive' : 'negative'}">${positive ? '+' : ''}${Number(factor.shap).toFixed(3)}</span></div><small>${window.Utils.escapeHtml(factor.detail)}</small></div>`;
            }).join('') : '<p class="state-empty">No explanation values are available.</p>'}
          </div></div>
        </section>

        <section class="card student-support-history" aria-labelledby="studentSupportHistoryTitle">
          <div class="card-header"><h2 class="card-title" id="studentSupportHistoryTitle">Support history</h2></div>
          <div class="card-body">${supportRecords.length ? `<ul class="support-history-list">${supportRecords.map((item) => `<li><div><strong>${window.Utils.escapeHtml(item.type)}</strong><span>${window.Utils.formatDate(item.date)}</span></div><p>${window.Utils.escapeHtml(item.notes || 'No notes recorded.')}</p>${window.Utils.renderStatusBadge(item.status)}</li>`).join('')}</ul>` : '<p class="state-empty">No support records are available for this semester.</p>'}</div>
        </section>
      `;
    } catch (error) {
      container.innerHTML = `<div class="data-state" role="alert">Unable to load your academic record. ${window.Utils.escapeHtml(error.message || 'The record service is unavailable.')}</div>`;
    }
  }


  async function downloadDeptCsvReport() {
    const button=document.getElementById('btnExportDeptReport');
    button.disabled=true;
    try {
      const semester=sessionStorage.getItem('academic_semester')||'sem5';
      const first=await window.API.getStudents({page:1,page_size:200,sort:'roll',order:'asc'});
      let students=[...(first.items||[])];
      for(let page=2;page<=(first.total_pages||1);page+=1){
        const next=await window.API.getStudents({page,page_size:200,sort:'roll',order:'asc'});
        students.push(...(next.items||[]));
      }
      const headings=['Student ID','Roll','Name','Division','Semester','Risk','Attendance %','Quiz average','Assignment %','Internal marks','Practical marks','Backlogs'];
      const rows=students.map((s)=>[s.id,s.roll,s.name,s.division,semester,s.risk_level,s.attendance_pct,s.quiz_avg,s.assignment_pct,s.internal_marks,s.practical_marks,s.backlogs]);
      const csv=[headings,...rows].map((row)=>row.map((value)=>`"${String(value??'').replace(/"/g,'""')}"`).join(',')).join('\r\n');
      const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));
      const anchor=document.createElement('a');anchor.href=url;anchor.download=`academic-risk-cohort-${semester}${window.Auth.getUser().mode==='demo'?'-demo':''}.csv`;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    } catch(error) {
      const state=document.getElementById('adminSystemState');if(state){state.textContent=`Cohort export failed: ${error.message}`;state.setAttribute('role','alert');}
    } finally { button.disabled=false; }
>>>>>>> 30fe354d4d9d61e17c7478d8850ed92ce9151705
  }

  function setupEventListeners() {
    const pills = document.querySelectorAll('.filter-pill-btn');
    pills.forEach(pill => {
      pill.addEventListener('click', () => {
        pills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        currentDivision = pill.dataset.division;
        loadDashboard();
      });
    });

    const btnCount = document.getElementById('btnChartModeCount');
    const btnPct = document.getElementById('btnChartModePct');
    if (btnCount && btnPct) {
      btnCount.addEventListener('click', () => {
        btnCount.classList.add('active');
        btnPct.classList.remove('active');
        chartAsPercentage = false;
        if (cachedSummary) renderCharts(cachedSummary);
      });
      btnPct.addEventListener('click', () => {
        btnPct.classList.add('active');
        btnCount.classList.remove('active');
        chartAsPercentage = true;
        if (cachedSummary) renderCharts(cachedSummary);
      });
    }

    const btnShapAll = document.getElementById('btnShapAll');
    const btnShapDrivers = document.getElementById('btnShapDrivers');
    if (btnShapAll && btnShapDrivers) {
      btnShapAll.addEventListener('click', () => {
        btnShapAll.classList.add('active');
        btnShapDrivers.classList.remove('active');
        shapOnlyDrivers = false;
        if (cachedSummary) renderCharts(cachedSummary);
      });
      btnShapDrivers.addEventListener('click', () => {
        btnShapDrivers.classList.add('active');
        btnShapAll.classList.remove('active');
        shapOnlyDrivers = true;
        if (cachedSummary) renderCharts(cachedSummary);
      });
    }

    window.addEventListener('academicSemesterChanged', () => {
      loadDashboard();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setupEventListeners();
      loadDashboard();
    });
  } else {
    setupEventListeners();
    loadDashboard();
  }
})();