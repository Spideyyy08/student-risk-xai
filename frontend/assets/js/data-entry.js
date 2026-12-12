/** Academic entry workflows using the established FastAPI contracts. */
(function () {
  'use strict';

  let batch = [];
  let students = [];
  const $ = (id) => document.getElementById(id);
  const message = (el, text, kind = 'info') => {
    el.className = `data-state state-${kind}`;
    el.setAttribute('role', kind === 'error' ? 'alert' : 'status');
    el.textContent = text;
    el.hidden = false;
    el.style.display = 'block';
  };

  async function init() {
    if (window.Auth.getUser().role === 'STUDENT') {
      location.replace('/pages/dashboard.html');
      return;
    }
    $('attDateInput').value = new Date().toISOString().slice(0, 10);
    setupTabs();
    setupForms();
    setupUpload();
    $('attDivisionSelect').addEventListener('change', renderStudentOptions);
    await loadOptions();
    window.addEventListener('academicSemesterChanged', loadOptions);
  }

  function setupTabs() {
    document.querySelectorAll('.tab-btn').forEach((btn) => btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((x) => {
        x.classList.toggle('active', x === btn);
        x.setAttribute('aria-selected', x === btn ? 'true' : 'false');
      });
      document.querySelectorAll('.tab-panel').forEach((panel) => panel.classList.toggle('active', panel.id === btn.dataset.tab));
    }));
  }

  async function loadOptions() {
    const status = $('entryLoadStatus');
    if (status) message(status, 'Loading students and subjects\u2026', 'loading');
    document.querySelectorAll('#attendanceEntryForm button[type=submit],#quizEntryForm button[type=submit],#assignEntryForm button[type=submit]').forEach((button) => { button.disabled = true; });
    try {
      const [response, subjects] = await Promise.all([
        window.API.getStudents({ page: 1, page_size: 200 }),
        window.API.getSubjectCatalog()
      ]);
      students = response.items || [];
      renderStudentOptions();
      ['attSubjectSelect', 'quizSubjectSelect', 'assSubjectSelect'].forEach((id) => {
        const el = $(id);
        el.replaceChildren(new Option('Select subject\u2026', ''));
        subjects.forEach((subject) => el.add(new Option(`${subject.code} \u2014 ${subject.name}`, subject.code)));
      });
      if (status) status.hidden = true;
      document.querySelectorAll('#attendanceEntryForm button[type=submit],#quizEntryForm button[type=submit],#assignEntryForm button[type=submit]').forEach((button) => { button.disabled = false; });
    } catch (error) {
      if (status) message(status, error.message, 'error');
    }
  }

  function renderStudentOptions() {
    const division = $('attDivisionSelect').value;
    const roster = students.filter((student) => division === 'ALL' || student.division === division);
    const attendance = $('attStudentSelect');
    attendance.replaceChildren(new Option('Select student\u2026', ''));
    roster.forEach((student) => attendance.add(new Option(`${student.name} (${student.roll})`, student.id)));
    ['quizStudentSelect', 'assStudentSelect'].forEach((id) => {
      const select = $(id);
      select.replaceChildren(new Option('Select student\u2026', ''));
      students.forEach((student) => select.add(new Option(`${student.name} (${student.roll}) \u2014 ${student.division}`, student.id)));
    });
  }

  function setupForms() {
    const forms = [
      {
        id: 'attendanceEntryForm', success: 'attSuccessMsg', error: 'attValError',
        build: () => ({ student_id: $('attStudentSelect').value, subject: $('attSubjectSelect').value, date: $('attDateInput').value, attendance_pct: Number($('attValueInput').value) }),
        send: window.API.postAttendance,
        valid: (x) => x.student_id && x.subject && x.date && Number.isFinite(x.attendance_pct) && x.attendance_pct >= 0 && x.attendance_pct <= 100,
        reset: () => { $('attValueInput').value = ''; }
      },
      {
        id: 'quizEntryForm', success: 'quizSuccessMsg', error: 'quizErrorMsg',
        build: () => ({ student_id: $('quizStudentSelect').value, subject: $('quizSubjectSelect').value, assessment: $('quizTypeSelect').value, score: Number($('quizScoreInput').value), max: Number($('quizMaxInput').value) }),
        send: window.API.postAssessments,
        valid: (x) => x.student_id && x.subject && x.assessment && x.max > 0 && x.score >= 0 && x.score <= x.max,
        reset: () => { $('quizScoreInput').value = ''; }
      },
      {
        id: 'assignEntryForm', success: 'assSuccessMsg', error: 'assSuccessMsg',
        build: () => ({ student_id: $('assStudentSelect').value, subject: $('assSubjectSelect').value, title: $('assTitleInput').value.trim(), status: $('assStatusSelect').value, score: Number($('assScoreInput').value) }),
        send: window.API.postAssignments,
        valid: (x) => x.student_id && x.subject && x.title && Number.isFinite(x.score) && x.score >= 0 && x.score <= 10,
        reset: () => { $('assTitleInput').value = ''; $('assScoreInput').value = ''; }
      }
    ];
    forms.forEach((cfg) => {
      const form = $(cfg.id);
      if (!form) return;
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const err = $(cfg.error);
        const ok = $(cfg.success);
        err.hidden = true;
        ok.hidden = true;
        const payload = cfg.build();
        if (!cfg.valid(payload)) {
          message(err, 'Check required fields and score ranges, then try again.', 'error');
          return;
        }
        const btn = form.querySelector('[type=submit]');
        btn.disabled = true;
        try {
          const result = await cfg.send(payload);
          const riskNote = result.prediction ? ` Updated risk: ${result.prediction.risk_level}.` : '';
          message(ok, `${result.message || 'The server accepted the academic entry.'}${riskNote}`, 'success');
          cfg.reset();
          await loadOptions();
        } catch (error) {
          message(err, error.message || 'The record could not be saved.', 'error');
        } finally {
          btn.disabled = false;
        }
      });
    });
  }

  function setupUpload() {
    const input = $('fileUploadInput');
    const browse = $('btnBrowseFile');
    const zone = $('dropZoneBox');
    const status = $('fileUploadStatus');
    const preview = $('previewTableContainer');
    const read = (file) => {
      if (!file) return;
      if (!file.name.toLowerCase().endsWith('.csv')) {
        message(status, 'Choose a .csv file. Spreadsheet formats are not supported.', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => message(status, 'The selected file could not be read.', 'error');
      reader.onload = () => {
        try {
          batch = parseCsv(String(reader.result));
          if (!batch.length) throw new Error('The CSV has no data rows.');
          renderPreview(batch.slice(0, 5));
          preview.hidden = false;
          preview.style.display = 'block';
          message(status, `${batch.length} CSV rows parsed. Review the preview before submitting.`, 'info');
        } catch (error) {
          batch = [];
          preview.hidden = true;
          message(status, error.message, 'error');
        }
      };
      reader.readAsText(file);
    };
    browse.addEventListener('click', () => input.click());
    input.addEventListener('change', () => read(input.files[0]));
    zone.addEventListener('dragover', (e) => { e.preventDefault(); });
    zone.addEventListener('drop', (e) => { e.preventDefault(); read(e.dataTransfer.files[0]); });
    $('btnDownloadTemplate').addEventListener('click', downloadTemplate);
    $('btnCancelBatch').addEventListener('click', () => { batch = []; preview.hidden = true; input.value = ''; status.hidden = true; });
    $('btnConfirmBatch').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      try {
        const res = await window.API.postImports({ records: batch });
        const failed = (res.errors || []).map((x) => `Row ${x.row}: ${x.message}`).join(' | ');
        message(status, [res.message, `${res.rows_ok} accepted; ${res.rows_failed} failed.`, failed].filter(Boolean).join(' '), res.rows_failed ? 'error' : 'success');
        if (!res.rows_failed) {
          preview.hidden = true;
          await loadOptions();
        }
      } catch (error) {
        message(status, error.message, 'error');
      } finally {
        btn.disabled = false;
      }
    });
  }

  function parseCsv(text) {
    const rows = [];
    let row = [];
    let cell = '';
    let quoted = false;
    for (let i = 0; i < text.length; i += 1) {
      const c = text[i];
      if (c === '"' && quoted && text[i + 1] === '"') { cell += '"'; i += 1; }
      else if (c === '"') { quoted = !quoted; }
      else if (c === ',' && !quoted) { row.push(cell.trim()); cell = ''; }
      else if ((c === '\n' || c === '\r') && !quoted) {
        if (c === '\r' && text[i + 1] === '\n') i += 1;
        row.push(cell.trim());
        if (row.some(Boolean)) rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += c;
      }
    }
    if (cell || row.length) { row.push(cell.trim()); rows.push(row); }
    if (rows.length < 2) throw new Error('CSV must include a header and at least one record.');
    const headers = rows[0].map((x) => x.toLowerCase());
    const required = ['roll', 'attendance', 'quiz', 'assignment', 'backlogs'];
    required.forEach((h) => { if (!headers.includes(h)) throw new Error(`CSV is missing required "${h}" column.`); });
    return rows.slice(1).map((r) => Object.fromEntries(headers.map((h, i) => [h, r[i] || '']))).map((r, i) => {
      if (!r.roll || !r.attendance || !r.quiz || !r.assignment || r.backlogs === '') throw new Error(`Row ${i + 2} is missing required data.`);
      return { roll: r.roll, name: r.name || null, division: r.division || null, attendance: r.attendance, quiz: r.quiz, assignment: r.assignment, backlogs: r.backlogs, outcome: r.outcome || null };
    });
  }

  function renderPreview(rows) {
    $('previewTableBody').innerHTML = rows.map((r) => `<tr><td>${window.Utils.escapeHtml(r.roll)}</td><td>${window.Utils.escapeHtml(r.name || '')}</td><td>${window.Utils.escapeHtml(r.division || '')}</td><td>${window.Utils.escapeHtml(r.attendance)}%</td><td>${window.Utils.escapeHtml(r.quiz)}</td><td>${window.Utils.escapeHtml(r.assignment)}%</td><td>${window.Utils.escapeHtml(r.backlogs)}</td></tr>`).join('');
  }

  function downloadTemplate() {
    const csv = 'roll,name,division,attendance,quiz,assignment,backlogs,outcome\n221101,Sample Student,SEDA-A,75,65,80,0,\n';
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'student-academic-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();