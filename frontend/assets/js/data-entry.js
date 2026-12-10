/**
 * Data Entry and Batch Ingestion Controller (Live MySQL + ML Re-scoring)
 */
(function() {
  'use strict';

  let currentBatchData = [];
  let cachedStudents = [];
  const modernSelects = {};

  async function init() {
    const user = window.Auth ? window.Auth.getUser() : null;
    if (user && user.role === 'STUDENT') {
      window.location.href = '/pages/dashboard.html';
      return;
    }

    const attDate = document.getElementById('attDateInput');
    if (attDate) attDate.value = new Date().toISOString().split('T')[0];

    setupTabs();
    await loadLiveDropdowns();
    setupForms();
    setupBulkUpload();

    window.addEventListener('academicSemesterChanged', loadLiveDropdowns);
  }

  function setupTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.tab;
        tabBtns.forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');

        document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
        const panel = document.getElementById(targetId);
        if (panel) panel.classList.add('active');
      });
    });
  }

  function refreshOrInitModern(id) {
    const el = document.getElementById(id);
    if (!el || !window.ModernSelect) return;
    if (modernSelects[id] && modernSelects[id].refresh) {
      modernSelects[id].refresh();
    } else {
      modernSelects[id] = new window.ModernSelect(el);
    }
  }

  function populateStudentSelect(id, students) {
    const select = document.getElementById(id);
    if (!select) return;
    select.innerHTML = '<option value="">Select student...</option>';
    students.forEach(st => {
      const opt = document.createElement('option');
      opt.value = st.id;
      opt.textContent = `${st.name} (${st.roll}) - Div ${st.division} [${st.risk_level} Risk]`;
      select.appendChild(opt);
    });
    refreshOrInitModern(id);
  }

  async function loadLiveDropdowns() {
    const sem = sessionStorage.getItem('academic_semester') || 'sem5';
    try {
      const [studentsRes, subjects] = await Promise.all([
        window.API.getStudents({ page: 1, page_size: 200, semester: sem }),
        window.API.getSubjectsCatalog(sem)
      ]);
      cachedStudents = studentsRes.items || [];

      const attDiv = document.getElementById('attDivisionSelect');
      const filteredForAtt = attDiv ? cachedStudents.filter(s => s.division === attDiv.value) : cachedStudents;
      populateStudentSelect('attStudentSelect', filteredForAtt);
      populateStudentSelect('quizStudentSelect', cachedStudents);
      populateStudentSelect('assStudentSelect', cachedStudents);

      if (subjects && subjects.length > 0) {
        const optsHtml = subjects.map(s => `<option value="${window.Utils.escapeHtml(s.code)}">${window.Utils.escapeHtml(s.code)} &mdash; ${window.Utils.escapeHtml(s.name)}</option>`).join('');
        ['attSubjectSelect', 'quizSubjectSelect', 'assSubjectSelect'].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.innerHTML = optsHtml;
        });
      }

      ['attDivisionSelect', 'attSubjectSelect', 'quizSubjectSelect', 'quizTypeSelect', 'assSubjectSelect', 'assStatusSelect'].forEach(refreshOrInitModern);

      if (attDiv && !attDiv.dataset.bound) {
        attDiv.dataset.bound = 'true';
        attDiv.addEventListener('change', () => {
          const subset = cachedStudents.filter(s => s.division === attDiv.value);
          populateStudentSelect('attStudentSelect', subset);
        });
      }
    } catch (err) {
      console.error('Failed to load live dropdowns:', err);
    }
  }

  function setupForms() {
    const attForm = document.getElementById('attendanceEntryForm');
    const attValInput = document.getElementById('attValueInput');
    const attValError = document.getElementById('attValError');
    const attSuccess = document.getElementById('attSuccessMsg');

    attForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      attValError.style.display = 'none';
      attSuccess.style.display = 'none';

      const val = Number(attValInput.value);
      if (isNaN(val) || val < 0 || val > 100) {
        attValError.textContent = 'Must be between 0 and 100%.';
        attValError.style.display = 'block';
        return;
      }

      try {
        const res = await window.API.postAttendance({
          student_id: document.getElementById('attStudentSelect').value,
          subject: document.getElementById('attSubjectSelect').value,
          date: document.getElementById('attDateInput').value,
          attendance_pct: val
        });
        attSuccess.textContent = res.message || 'Attendance record stored and risk recomputed.';
        attSuccess.style.display = 'block';
        attValInput.value = '';
      } catch (err) {
        attValError.textContent = err.message || 'Failed to save attendance.';
        attValError.style.display = 'block';
      }
    });

    const quizForm = document.getElementById('quizEntryForm');
    const quizScoreInput = document.getElementById('quizScoreInput');
    const quizMaxInput = document.getElementById('quizMaxInput');
    const quizErrorMsg = document.getElementById('quizErrorMsg');
    const quizSuccessMsg = document.getElementById('quizSuccessMsg');

    quizForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      quizErrorMsg.style.display = 'none';
      quizSuccessMsg.style.display = 'none';

      const score = Number(quizScoreInput.value);
      const max = Number(quizMaxInput.value);

      if (isNaN(score) || score < 0 || max <= 0 || score > max) {
        quizErrorMsg.textContent = 'Marks obtained must be between 0 and maximum marks.';
        quizErrorMsg.style.display = 'block';
        return;
      }

      try {
        const res = await window.API.postAssessments({
          student_id: document.getElementById('quizStudentSelect').value,
          subject: document.getElementById('quizSubjectSelect').value,
          assessment: document.getElementById('quizTypeSelect').value,
          score,
          max
        });
        quizSuccessMsg.textContent = res.message || 'Assessment score logged and risk recomputed.';
        quizSuccessMsg.style.display = 'block';
        quizScoreInput.value = '';
      } catch (err) {
        quizErrorMsg.textContent = err.message || 'Failed to save assessment.';
        quizErrorMsg.style.display = 'block';
      }
    });

    const assForm = document.getElementById('assignEntryForm');
    const assSuccessMsg = document.getElementById('assSuccessMsg');

    assForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      assSuccessMsg.style.display = 'none';

      try {
        const res = await window.API.postAssignments({
          student_id: document.getElementById('assStudentSelect').value,
          subject: document.getElementById('assSubjectSelect').value,
          title: document.getElementById('assTitleInput').value,
          status: document.getElementById('assStatusSelect').value,
          score: document.getElementById('assScoreInput').value
        });
        assSuccessMsg.textContent = res.message || 'Assignment recorded and risk recomputed.';
        assSuccessMsg.style.display = 'block';
        document.getElementById('assTitleInput').value = '';
      } catch (err) {
        alert(err.message || 'Failed to save assignment.');
      }
    });
  }

  function setupBulkUpload() {
    const dropZone = document.getElementById('dropZoneBox');
    const fileInput = document.getElementById('fileUploadInput');
    const btnBrowse = document.getElementById('btnBrowseFile');
    const btnDownload = document.getElementById('btnDownloadTemplate');
    const statusMsg = document.getElementById('fileUploadStatus');
    const previewContainer = document.getElementById('previewTableContainer');
    const btnConfirm = document.getElementById('btnConfirmBatch');
    const btnCancel = document.getElementById('btnCancelBatch');

    btnBrowse.addEventListener('click', () => fileInput.click());

    dropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropZone.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));

    dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        processUploadedFile(e.dataTransfer.files[0]);
      }
    });

    fileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        processUploadedFile(e.target.files[0]);
      }
    });

    btnDownload.addEventListener('click', generateTemplateCsv);

    btnCancel.addEventListener('click', () => {
      previewContainer.style.display = 'none';
      statusMsg.style.display = 'none';
      fileInput.value = '';
      currentBatchData = [];
    });

    btnConfirm.addEventListener('click', async () => {
      if (currentBatchData.length === 0) return;
      btnConfirm.disabled = true;
      btnConfirm.textContent = 'Ingesting & Predicting...';

      try {
        const res = await window.API.postImports({ records: currentBatchData });
        statusMsg.style.color = res.rows_failed > 0 ? 'var(--risk-medium)' : 'var(--risk-low)';
        let msg = `${res.message} (Succeeded: ${res.rows_ok}, Failed: ${res.rows_failed})`;
        if (res.errors && res.errors.length > 0) {
          msg += ` — First error: Row ${res.errors[0].row}: ${res.errors[0].message}`;
        }
        statusMsg.textContent = msg;
        statusMsg.style.display = 'block';
        previewContainer.style.display = 'none';
      } catch (err) {
        statusMsg.style.color = 'var(--risk-high)';
        statusMsg.textContent = err.message || 'Batch ingestion error.';
        statusMsg.style.display = 'block';
      } finally {
        btnConfirm.disabled = false;
        btnConfirm.textContent = 'Confirm & Run Model Ingestion';
      }
    });
  }

  function processUploadedFile(file) {
    const statusMsg = document.getElementById('fileUploadStatus');
    const previewContainer = document.getElementById('previewTableContainer');

    if (!file.name.toLowerCase().endsWith('.csv')) {
      statusMsg.style.color = 'var(--risk-high)';
      statusMsg.textContent = 'Please upload a .csv file matching the downloadable template.';
      statusMsg.style.display = 'block';
      previewContainer.style.display = 'none';
      return;
    }

    statusMsg.style.color = 'var(--ink)';
    statusMsg.textContent = `Reading ${file.name} (${(file.size / 1024).toFixed(1)} KB)...`;
    statusMsg.style.display = 'block';

    const reader = new FileReader();
    reader.onload = function(e) {
      const lines = e.target.result.split(/\r?\n/).filter(l => l.trim().length > 0);
      if (lines.length <= 1) {
        statusMsg.style.color = 'var(--risk-high)';
        statusMsg.textContent = 'CSV file has no data rows.';
        previewContainer.style.display = 'none';
        return;
      }

      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      const rows = [];
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(',').map(s => s.trim());
        if (parts.length < 4) continue;
        const byCol = {};
        headers.forEach((h, idx) => { byCol[h] = parts[idx]; });
        rows.push({
          roll: byCol.roll || parts[1] || '',
          name: byCol.name || parts[2] || '',
          division: byCol.division || parts[3] || 'SEDA-A',
          attendance: byCol.attendance_pct || byCol.attendance || parts[5] || '75',
          quiz: byCol.quiz_score || byCol.quiz || parts[6] || '65',
          assignment: byCol.assignments_pct || byCol.assignment || parts[7] || '80',
          backlogs: byCol.backlogs || parts[9] || '0'
        });
      }

      if (rows.length === 0) {
        statusMsg.style.color = 'var(--risk-high)';
        statusMsg.textContent = 'No valid rows found in CSV.';
        previewContainer.style.display = 'none';
        return;
      }

      currentBatchData = rows;
      renderPreviewRows(rows.slice(0, 5));
    };

    reader.onerror = function() {
      statusMsg.style.color = 'var(--risk-high)';
      statusMsg.textContent = 'Failed to read CSV file.';
      previewContainer.style.display = 'none';
    };

    reader.readAsText(file);
  }

  function renderPreviewRows(rows) {
    const previewContainer = document.getElementById('previewTableContainer');
    const previewTbody = document.getElementById('previewTableBody');

    previewTbody.innerHTML = rows.map(r => `
      <tr>
        <td class="col-num">${window.Utils.escapeHtml(r.roll)}</td>
        <td><strong>${window.Utils.escapeHtml(r.name)}</strong></td>
        <td>${window.Utils.escapeHtml(r.division)}</td>
        <td class="col-num">${window.Utils.escapeHtml(r.attendance)}%</td>
        <td class="col-num">${window.Utils.escapeHtml(r.quiz)}/100</td>
        <td class="col-num">${window.Utils.escapeHtml(r.assignment)}%</td>
        <td class="col-num">${window.Utils.escapeHtml(r.backlogs)}</td>
      </tr>
    `).join('');

    previewContainer.style.display = 'block';
  }

  function generateTemplateCsv() {
    const headers = 'student_id,roll,name,division,subject,attendance_pct,quiz_score,assignments_pct,internal_marks,backlogs\n';
    const sampleRows = [
      'STU101,221101,Aditya Kulkarni,SEDA-A,CS301,54,46,50,14,2\n',
      'STU102,221102,Neha Joshi,SEDA-A,CS301,62,52,65,16,1\n',
      'STU103,221103,Rohan Deshmukh,SEDA-A,CS301,48,38,45,11,3\n'
    ].join('');

    const blob = new Blob([headers + sampleRows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'vit_student_academic_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();