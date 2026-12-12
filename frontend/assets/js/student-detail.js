/**
 * Student Detail Page Controller
 */
(function () {
  'use strict';

  const urlParams = new URLSearchParams(window.location.search);
  const viewer = window.Auth ? window.Auth.getUser() : {};
  const studentId = viewer.role === 'STUDENT' ? (viewer.studentId || '') : (urlParams.get('id') || '');
  let currentStudent = null;
  let hasRenderedCharts = { subjects: false, trends: false };
  let semesterListenerAttached = false;
  let tabsBound = false;
  let modalBound = false;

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
      if (!tabsBound) { setupTabs(); tabsBound = true; }
      setupModal(student);
      if (!semesterListenerAttached) {
        semesterListenerAttached = true;
        window.addEventListener('academicSemesterChanged', () => {
          hasRenderedCharts = { subjects: false, trends: false };
          init();
        });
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

    const simBtn = document.getElementById('btnOpenSimulator');
    if (simBtn) simBtn.href = `/pages/what-if.html?student_id=${encodeURIComponent(student.id)}`;

    const user = window.Auth ? window.Auth.getUser() : null;
    const intBtn = document.getElementById('btnLogIntervention');
    if (intBtn && user && user.role === 'STUDENT') intBtn.style.display = 'none';
  }

  async function renderOverviewTab(student) {
    document.getElementById('indAttendance').textContent = `${student.attendance_pct}%`;
    document.getElementById('indQuiz').textContent = `${student.quiz_avg}/100`;
    document.getElementById('indAssignment').textContent = `${student.assignment_pct}%`;
    document.getElementById('indInternal').textContent = `${student.internal_marks}/30`;
    document.getElementById('indBacklogs').textContent = `${student.backlogs} course(s)`;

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
    if (predMeta) {
      predMeta.textContent = [
        prediction.model_version ? `Model ${prediction.model_version}` : '',
        prediction.low_confidence ? 'Low confidence' : '',
        prediction.updated_at ? `Updated ${window.Utils.formatDate(prediction.updated_at)}` : ''
      ].filter(Boolean).join(' \u00B7 ') || 'Current model output';
    }

    try {
      const exp = await window.API.getExplanation(student.id);
      renderShapFactors(exp.factors);
    } catch (err) {
      console.error('Error fetching SHAP explanation:', err);
      document.getElementById('shapListContainer').innerHTML = '<div class="state-error">Unable to load SHAP factors.</div>';
    }
  }

  function renderFollowupList(followups) {
    if (!followups || !followups.length) return '';
    return `
      <ul style="list-style: none; margin-top: 6px; padding-left: 10px; border-left: 2px solid var(--border-soft);">
        ${followups.map((f) => `
          <li style="margin-top: 4px; font-size: 12px; color: var(--text-muted);">
            <span class="mono">${window.Utils.escapeHtml(f.created_at)}</span>
            ${f.status ? `&middot; <strong>${window.Utils.escapeHtml(f.status)}</strong>` : ''}
            &mdash; ${window.Utils.escapeHtml(f.note)}
          </li>
        `).join('')}
      </ul>
    `;
  }

  async function renderInterventionHistory(student) {
    const tbody = document.getElementById('profileInterventionsBody');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="4" class="state-loading">Loading support history\u2026</td></tr>';
    const isStaff = viewer.role === 'TEACHER' || viewer.role === 'ADMIN';
    const feedback = document.getElementById('interventionFeedback');

    try {
      const activeSem = sessionStorage.getItem('academic_semester') || 'sem5';
      const items = await window.API.getInterventions({ student_id: student.id, semester: activeSem });
      const filtered = (items || []).filter((item) => item.semester === activeSem || !item.semester);

      if (!filtered.length) {
        tbody.innerHTML = '<tr><td colspan="4" class="state-empty">No interventions recorded for this semester.</td></tr>';
        return;
      }

      tbody.innerHTML = filtered.map((item) => `
        <tr>
          <td class="col-num" style="white-space: nowrap;">${window.Utils.formatDate(item.date)}</td>
          <td>${window.Utils.escapeHtml(item.type)}</td>
          <td>
            <div style="display: flex; flex-direction: column; gap: 4px; align-items: flex-start;">
              ${window.Utils.renderStatusBadge(item.status)}
              ${isStaff ? `
                <select class="form-select profile-int-status" data-int-id="${item.id}" style="padding: 2px 24px 2px 6px; font-size: 11.5px; width: auto;" aria-label="Update intervention status">
                  <option value="Planned" ${item.status === 'Planned' ? 'selected' : ''}>Planned</option>
                  <option value="In progress" ${item.status === 'In progress' ? 'selected' : ''}>In progress</option>
                  <option value="Completed" ${item.status === 'Completed' ? 'selected' : ''}>Completed</option>
                </select>
              ` : ''}
            </div>
          </td>
          <td>
            <div>${window.Utils.escapeHtml(item.notes || '')}</div>
            ${renderFollowupList(item.followups)}
            ${isStaff ? `
              <form class="profile-followup-form" data-int-id="${item.id}" style="display: flex; gap: 6px; margin-top: 8px;">
                <input type="text" class="form-control" name="followup_note" placeholder="Add follow-up note\u2026" style="min-height: 30px; height: 30px; font-size: 12px;" />
                <button type="submit" class="btn btn-secondary btn-sm">Add</button>
              </form>
            ` : ''}
          </td>
        </tr>
      `).join('');

      if (isStaff) {
        tbody.querySelectorAll('.profile-int-status').forEach((sel) => {
          sel.addEventListener('change', async (e) => {
            const id = e.target.dataset.intId;
            e.target.disabled = true;
            try {
              await window.API.updateIntervention(id, { status: e.target.value });
              await renderInterventionHistory(student);
              if (feedback) {
                feedback.textContent = 'Intervention status updated.';
                feedback.hidden = false;
              }
            } catch (err) {
              if (feedback) {
                feedback.textContent = err.message || 'Failed to update intervention status.';
                feedback.hidden = false;
              }
              await renderInterventionHistory(student);
            }
          });
        });

        tbody.querySelectorAll('.profile-followup-form').forEach((fForm) => {
          fForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const id = fForm.dataset.intId;
            const input = fForm.querySelector('input[name="followup_note"]');
            const note = input ? input.value.trim() : '';
            if (!note) return;
            const btn = fForm.querySelector('button[type="submit"]');
            if (btn) btn.disabled = true;
            try {
              await window.API.addInterventionFollowup(id, { note });
              await renderInterventionHistory(student);
              if (feedback) {
                feedback.textContent = 'Follow-up note saved.';
                feedback.hidden = false;
              }
            } catch (err) {
              if (feedback) {
                feedback.textContent = err.message || 'Failed to save follow-up note.';
                feedback.hidden = false;
              }
              if (btn) btn.disabled = false;
            }
          });
        });
      }
    } catch (error) {
      tbody.innerHTML = `<tr><td colspan="4" class="state-error" role="alert">${window.Utils.escapeHtml(error.message)}</td></tr>`;
    }
  }

  function renderShapFactors(factors) {
    const container = document.getElementById('shapListContainer');
    if (!container) return;
    if (!factors || factors.length === 0) {
      container.innerHTML = '<div class="state-empty">No explanation weights computed.</div>';
      return;
    }

    container.innerHTML = factors.map((f) => {
      const isPositive = f.shap >= 0;
      const absVal = Math.min(100, Math.round(Math.abs(f.shap) * 200));
      const sign = isPositive ? '+' : '';
      return `
        <div class="shap-item">
          <div class="shap-header">
            <span class="shap-feature">${window.Utils.escapeHtml(f.label)}: <strong class="mono">${window.Utils.escapeHtml(f.value)}</strong></span>
            <span class="shap-contribution-text ${isPositive ? 'positive' : 'negative'}">${sign}${f.shap} contribution</span>
          </div>
          <div class="shap-visual">
            <div class="shap-axis"></div>
            <div class="shap-bar-container">
              <div class="shap-bar-side-left">${!isPositive ? `<div class="shap-bar-negative" style="width: ${absVal}%;"></div>` : ''}</div>
              <div class="shap-bar-side-right">${isPositive ? `<div class="shap-bar-positive" style="width: ${absVal}%;"></div>` : ''}</div>
            </div>
          </div>
          <small class="text-muted">${window.Utils.escapeHtml(f.detail)}</small>
        </div>
      `;
    }).join('');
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

      tbody.innerHTML = subjects.map((sub) => {
        let statusBadge = '<span class="badge badge-risk-low">Satisfactory</span>';
        if (sub.status === 'Critical') statusBadge = '<span class="badge badge-risk-high">Critical</span>';
        else if (sub.status === 'Attention') statusBadge = '<span class="badge badge-risk-medium">Needs Attention</span>';
        return `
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
      }).join('');

      if (window.Charts) window.Charts.renderSubjectBarChart('subjectBarCanvas', subjects);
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
      } else {
        const period = document.getElementById('trendPeriod');
        if (period) period.textContent = `${trends.months[0]} to ${trends.months[trends.months.length - 1]}`;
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

      container.innerHTML = recs.map((rec) => `
        <div class="rec-card">
          <div class="rec-main">
            <div class="rec-header">
              ${window.Utils.renderPriorityBadge(rec.priority)}
              <span class="rec-subject">&bull; ${window.Utils.escapeHtml(rec.subject || 'General')}</span>
            </div>
            <div class="rec-action">${window.Utils.escapeHtml(rec.action)}</div>
            <div class="rec-reason">${window.Utils.escapeHtml(rec.reason)}</div>
          </div>
          <label class="rec-assign-box">
            <input type="checkbox" ${rec.assigned ? 'checked' : ''} data-rec-id="${rec.id}" ${viewer.role === 'STUDENT' ? 'disabled' : ''} />
            <span>Mark as assigned</span>
          </label>
        </div>
      `).join('');

      container.querySelectorAll('[data-rec-id]').forEach((checkbox) => {
        checkbox.addEventListener('change', async () => {
          checkbox.disabled = true;
          try {
            await window.API.updateRecommendation(student.id, checkbox.dataset.recId, checkbox.checked);
          } catch (error) {
            checkbox.checked = !checkbox.checked;
            const note = document.createElement('p');
            note.className = 'state-error';
            note.setAttribute('role', 'alert');
            note.textContent = `Assignment update failed: ${error.message}`;
            container.prepend(note);
          } finally {
            checkbox.disabled = viewer.role === 'STUDENT';
          }
        });
      });
    } catch (err) {
      console.error('Error rendering recommendations:', err);
      container.innerHTML = '<div class="state-error">Failed to load recommendations.</div>';
    }
  }

  function setupTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.tab;
        tabBtns.forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');

        document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
        const panel = document.getElementById(targetId);
        if (panel) panel.classList.add('active');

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
    const saveBtn = document.getElementById('btnSaveModal');
    const errBox = document.getElementById('modalError');
    if (!modal) return;

    studentNameInput.value = `${student.name} (${student.roll})`;
    dateInput.value = new Date().toISOString().split('T')[0];

    if (modalBound) return;
    modalBound = true;

    const openModal = () => {
      errBox.hidden = true;
      errBox.textContent = '';
      modal.classList.add('open');
    };
    const closeModal = () => {
      modal.classList.remove('open');
      errBox.hidden = true;
      errBox.textContent = '';
    };

    openBtn.addEventListener('click', openModal);
    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errBox.hidden = true;
      errBox.textContent = '';

      const type = document.getElementById('modalInterventionType').value;
      const statusEl = document.getElementById('modalInterventionStatus');
      const status = statusEl ? statusEl.value : 'Planned';
      const date = document.getElementById('modalDate').value;
      const notes = document.getElementById('modalNotes').value.trim();

      if (!notes) {
        errBox.textContent = 'Please enter intervention notes.';
        errBox.hidden = false;
        return;
      }

      if (saveBtn) saveBtn.disabled = true;
      try {
        const result = await window.API.createIntervention({
          student_id: currentStudent.id,
          type,
          date,
          status,
          notes
        });
        document.getElementById('modalNotes').value = '';
        closeModal();
        await renderInterventionHistory(currentStudent);
        const feedback = document.getElementById('interventionFeedback');
        if (feedback) {
          feedback.textContent = result.demo_only
            ? result.message
            : (result.item ? `Intervention (${result.item.status}) saved for ${result.item.student_name}.` : 'Intervention recorded.');
          feedback.hidden = false;
        }
      } catch (err) {
        errBox.textContent = err.message || 'Failed to save intervention.';
        errBox.hidden = false;
      } finally {
        if (saveBtn) saveBtn.disabled = false;
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();