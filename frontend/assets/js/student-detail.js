/**
 * Student Detail Page Controller
 */
(function() {
  'use strict';

  const urlParams = new URLSearchParams(window.location.search);
  const viewer = window.Auth ? window.Auth.getUser() : {};
  const studentId = viewer.role === 'STUDENT' ? viewer.studentId : (urlParams.get('id') || '');
  let currentStudent = null;
  let hasRenderedCharts = { subjects: false, trends: false };
  let semesterListenerAttached = false;

  async function init() {
    const dataQualityNotice = document.getElementById('profileDataQualityNotice');
    if (dataQualityNotice) dataQualityNotice.hidden = viewer.mode === 'demo';
    try {
      if (!studentId) throw new Error('A student identifier is required.');
      const student = await window.API.getStudentById(studentId);
      currentStudent = student;
      renderHeader(student);
      await renderOverviewTab(student);
      await renderInterventionHistory(student);
      setupTabs();
      setupModal(student);
      if (!semesterListenerAttached) {
        semesterListenerAttached = true;
        window.addEventListener('academicSemesterChanged', () => { hasRenderedCharts={subjects:false,trends:false}; init(); });
      }
    } catch (err) {
      console.error('Failed to load student details:', err);
      const state = document.getElementById('profileErrorState');
      if (state) {
        state.textContent = err.message || 'Student record could not be loaded.';
        state.hidden = false;
      }
      document.querySelector('.student-header-box')?.setAttribute('hidden', '');
      document.querySelector('.tabs-nav')?.setAttribute('hidden', '');
      document.querySelectorAll('.tab-panel').forEach((panel) => panel.setAttribute('hidden', ''));
    }
  }

  function renderHeader(student) {
    document.getElementById('studentName').textContent = student.name;
    document.getElementById('studentRoll').textContent = student.roll;
    document.getElementById('studentDiv').textContent = student.division;
    document.getElementById('studentSem').textContent = (student.semester || '').replace(/^Semester\s+/i, '');
    document.getElementById('studentUpdated').textContent = window.Utils.formatDate(student.updated_at);
    document.getElementById('studentRiskBadge').innerHTML = window.Utils.renderRiskBadge(student.risk_level);

    // Link simulator button
    const simBtn = document.getElementById('btnOpenSimulator');
    if (simBtn) {
      simBtn.href = `/pages/what-if.html?student_id=${encodeURIComponent(student.id)}`;
    }

    // Hide log intervention action for students
    const user = window.Auth ? window.Auth.getUser() : null;
    const intBtn = document.getElementById('btnLogIntervention');
    if (intBtn && user && user.role === 'STUDENT') {
      intBtn.style.display = 'none';
    }
  }

  async function renderOverviewTab(student) {
    // 1. Key indicators
    document.getElementById('indAttendance').textContent = `${student.attendance_pct}%`;
    document.getElementById('indQuiz').textContent = `${student.quiz_avg}/100`;
    document.getElementById('indAssignment').textContent = `${student.assignment_pct}%`;
    document.getElementById('indInternal').textContent = `${student.internal_marks}/30`;
    document.getElementById('indBacklogs').textContent = `${student.backlogs} course(s)`;

    // 2. Probabilities
    const prediction = await window.API.getPrediction(student.id);
    const probs = prediction.probabilities || student.probabilities;
    const pLow = Math.round(probs.low * 100);
    const pMed = Math.round(probs.medium * 100);
    const pHigh = Math.round(probs.high * 100);

    document.getElementById('probLowBar').style.width = `${pLow}%`;
    document.getElementById('probLowVal').textContent = `${pLow}%`;
    document.getElementById('probMedBar').style.width = `${pMed}%`;
    document.getElementById('probMedVal').textContent = `${pMed}%`;
    document.getElementById('probHighBar').style.width = `${pHigh}%`;
    document.getElementById('probHighVal').textContent = `${pHigh}%`;

    const predMeta = document.getElementById('predictionMeta');
    if (predMeta) predMeta.textContent = [prediction.model_version ? `Model ${prediction.model_version}` : '', prediction.low_confidence ? 'Low confidence' : '', prediction.updated_at ? `Updated ${window.Utils.formatDate(prediction.updated_at)}` : ''].filter(Boolean).join(' · ') || 'Current model output';

    // 3. SHAP factors
    try {
      const exp = await window.API.getExplanation(student.id);
      renderShapFactors(exp.factors);
    } catch (err) {
      console.error('Error fetching SHAP explanation:', err);
      document.getElementById('shapListContainer').innerHTML = '<div class="state-error">Unable to load SHAP factors.</div>';
    }
  }

  async function renderInterventionHistory(student) {
    const tbody=document.getElementById('profileInterventionsBody'); if(!tbody)return;
    tbody.innerHTML='<tr><td colspan="4" class="state-loading">Loading support history…</td></tr>';
    try { const items=await window.API.getInterventions({student_id:student.id}); const filtered=items.filter((item)=>item.semester===student.semester_code||item.semester===`sem${student.semester}`||item.semester===sessionStorage.getItem('academic_semester')||!item.semester);
      tbody.innerHTML=filtered.length?filtered.map((item)=>`<tr><td>${window.Utils.formatDate(item.date)}</td><td>${window.Utils.escapeHtml(item.type)}</td><td>${window.Utils.renderStatusBadge(item.status)}</td><td>${window.Utils.escapeHtml(item.notes||'')}</td></tr>`).join(''):'<tr><td colspan="4" class="state-empty">No interventions recorded for this semester.</td></tr>';
    } catch(error) { tbody.innerHTML=`<tr><td colspan="4" class="state-error" role="alert">${window.Utils.escapeHtml(error.message)}</td></tr>`; }
  }

  function renderShapFactors(factors) {
    const container = document.getElementById('shapListContainer');
    if (!container) return;

    if (!factors || factors.length === 0) {
      container.innerHTML = '<div class="state-empty">No explanation weights computed.</div>';
      return;
    }

    let html = '';
    factors.forEach(f => {
      const isPositive = f.shap >= 0; // positive pushes risk towards high
      const absVal = Math.min(100, Math.round(Math.abs(f.shap) * 200)); // normalized visual width
      const sign = isPositive ? '+' : '';

      html += `
        <div class="shap-item">
          <div class="shap-header">
            <span class="shap-feature">${window.Utils.escapeHtml(f.label)}: <strong class="mono">${window.Utils.escapeHtml(f.value)}</strong></span>
            <span class="shap-contribution-text ${isPositive ? 'positive' : 'negative'}">
              ${sign}${f.shap} contribution
            </span>
          </div>
          <div class="shap-visual">
            <div class="shap-axis"></div>
            <div class="shap-bar-container">
              <div class="shap-bar-side-left">
                ${!isPositive ? `<div class="shap-bar-negative" style="width: ${absVal}%;"></div>` : ''}
              </div>
              <div class="shap-bar-side-right">
                ${isPositive ? `<div class="shap-bar-positive" style="width: ${absVal}%;"></div>` : ''}
              </div>
            </div>
          </div>
          <small class="text-muted">${window.Utils.escapeHtml(f.detail)}</small>
        </div>
      `;
    });

    container.innerHTML = html;
  }

  async function renderSubjectsTab(student) {
    if (hasRenderedCharts.subjects) return;
    try {
      const subjects = await window.API.getSubjects(student.id);
      const tbody = document.getElementById('subjectsTableBody');

      if (!subjects.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="state-empty">No subject data is available.</td></tr>';
        setChartState('subjectBarCanvas', 'No subject data is available.');
        hasRenderedCharts.subjects = true;
        return;
      }
      let tableHtml = '';
      subjects.forEach(sub => {
        let statusBadge = '<span class="badge badge-risk-low">Satisfactory</span>';
        if (sub.status === 'Critical') {
          statusBadge = '<span class="badge badge-risk-high">Critical</span>';
        } else if (sub.status === 'Attention') {
          statusBadge = '<span class="badge badge-risk-medium">Needs Attention</span>';
        }

        tableHtml += `
          <tr>
            <td class="col-num">${window.Utils.escapeHtml(sub.subject_code)}</td>
            <td><strong>${window.Utils.escapeHtml(sub.subject_name)}</strong></td>
            <td class="col-num">${sub.attendance_pct}%</td>
            <td class="col-num">${sub.quiz_avg}/100</td>
            <td class="col-num">${sub.assignment_pct}%</td>
            <td class="col-num">${sub.internal_marks}/30</td>
            <td>${statusBadge}</td>
          </tr>
        `;
      });
      tbody.innerHTML = tableHtml;

      if (window.Charts) {
        window.Charts.renderSubjectBarChart('subjectBarCanvas', subjects);
      }
      hasRenderedCharts.subjects = true;
    } catch (err) {
      console.error('Error rendering subjects:', err);
      const tbody = document.getElementById('subjectsTableBody');
      if (tbody) tbody.innerHTML = `<tr><td colspan="7" class="state-error" role="alert">${window.Utils.escapeHtml(err.message || 'Subject data could not be loaded.')}</td></tr>`;
      setChartState('subjectBarCanvas', err.message || 'Subject data could not be loaded.');
    }
  }

  async function renderTrendsTab(student) {
    if (hasRenderedCharts.trends) return;
    try {
      const trends = await window.API.getTrends(student.id);
      if (!trends.months?.length) {
        setChartState('trendLineCanvas', 'No trend data is available.');
      } else if (trends.months.length) {
        const period=document.getElementById('trendPeriod'); if(period) period.textContent=`${trends.months[0]} to ${trends.months[trends.months.length-1]}`;
        if (window.Charts) window.Charts.renderStudentTrendsChart('trendLineCanvas', trends);
      }
      if (!trends.past_sgpa?.length) setChartState('sgpaBarCanvas', 'No past SGPA data is available.');
      else if (window.Charts) window.Charts.renderSgpaChart('sgpaBarCanvas', trends.past_sgpa);
      hasRenderedCharts.trends = true;
    } catch (err) {
      console.error('Error rendering trends:', err);
      const period = document.getElementById('trendPeriod');
      if (period) period.textContent = 'Unavailable';
      setChartState('trendLineCanvas', err.message || 'Trend data could not be loaded.');
      setChartState('sgpaBarCanvas', err.message || 'SGPA data could not be loaded.');
    }
  }

  function setChartState(canvasId, message) {
    const canvas = document.getElementById(canvasId);
    const region = canvas?.parentElement;
    if (!region) return;
    canvas.hidden = true;
    let state = region.querySelector('.data-state');
    if (!state) {
      state = document.createElement('div');
      state.className = 'data-state';
      state.setAttribute('role', 'status');
      region.appendChild(state);
    }
    state.textContent = message;
  }

  async function renderRecsTab(student) {
    const container = document.getElementById('recsContainer');
    try {
      const recs = await window.API.getRecommendations(student.id);
      if (!recs || recs.length === 0) {
        container.innerHTML = '<div class="state-empty">No active recommendations for this student.</div>';
        return;
      }

      let html = '';
      recs.forEach((rec, idx) => {
        html += `
          <div class="rec-card">
            <div class="rec-main">
              <div class="rec-header">
                ${window.Utils.renderPriorityBadge(rec.priority)}
                <span class="rec-subject">&bull; ${window.Utils.escapeHtml(rec.subject)}</span>
              </div>
              <div class="rec-action">${window.Utils.escapeHtml(rec.action)}</div>
              <div class="rec-reason">${window.Utils.escapeHtml(rec.reason)}</div>
            </div>
            <label class="rec-assign-box">
              <input type="checkbox" ${rec.assigned ? 'checked' : ''} data-rec-id="${rec.id}" ${viewer.role === 'STUDENT' ? 'disabled' : ''} />
              <span>Mark as assigned</span>
            </label>
          </div>
        `;
      });
      container.innerHTML = html;
      container.querySelectorAll('[data-rec-id]').forEach((checkbox) => checkbox.addEventListener('change', async () => {
        checkbox.disabled = true;
        try { await window.API.updateRecommendation(student.id, checkbox.dataset.recId, checkbox.checked); }
        catch (error) { checkbox.checked = !checkbox.checked; const note = document.createElement('p'); note.className='state-error'; note.setAttribute('role','alert'); note.textContent=`Assignment update failed: ${error.message}`; container.prepend(note); }
        finally { checkbox.disabled = viewer.role === 'STUDENT'; }
      }));
    } catch (err) {
      console.error('Error rendering recommendations:', err);
      container.innerHTML = '<div class="state-error">Failed to load recommendations.</div>';
    }
  }

  function setupTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.tab;

        // Active state on buttons
        tabBtns.forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');

        // Toggle panels
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
        const panel = document.getElementById(targetId);
        if (panel) panel.classList.add('active');

        // Trigger chart render when tabs become visible
        if (targetId === 'tabSubjects') renderSubjectsTab(currentStudent);
        if (targetId === 'tabTrends') renderTrendsTab(currentStudent);
        if (targetId === 'tabRecs') renderRecsTab(currentStudent);
      });
    });
  }

  function setupModal(student) {
    const modal = document.getElementById('interventionModal');
    const openBtn = document.getElementById('btnLogIntervention');
    const closeBtn = document.getElementById('btnCloseModal');
    const cancelBtn = document.getElementById('btnCancelModal');
    const form = document.getElementById('quickInterventionForm');
    const studentNameInput = document.getElementById('modalStudentName');
    const dateInput = document.getElementById('modalDate');

    if (!modal) return;

    studentNameInput.value = `${student.name} (${student.roll})`;
    dateInput.value = new Date().toISOString().split('T')[0];


    const openModal = () => modal.classList.add('open');
    const closeModal = () => {
      modal.classList.remove('open');
      document.getElementById('modalError').style.display = 'none';
    };

    openBtn.addEventListener('click', openModal);
    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const type = document.getElementById('modalInterventionType').value;
      const date = document.getElementById('modalDate').value;
      const notes = document.getElementById('modalNotes').value.trim();
      const errBox = document.getElementById('modalError');

      if (!notes) {
        errBox.textContent = 'Please enter intervention notes.';
        errBox.style.display = 'block';
        return;
      }

      try {
        const result = await window.API.createIntervention({
          student_id: student.id,
          type,
          date,
          status: 'Planned',
          notes
        });
        closeModal();
        await renderInterventionHistory(student);
        const feedback=document.getElementById('interventionFeedback');
        if(feedback){feedback.textContent=result.demo_only ? result.message : (result.item ? `Intervention ${result.item.status.toLowerCase()} for ${result.item.student_name}.` : 'Intervention recorded.'); feedback.hidden=false;}
      } catch (err) {
        errBox.textContent = err.message || 'Failed to save intervention.';
        errBox.style.display = 'block';
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
