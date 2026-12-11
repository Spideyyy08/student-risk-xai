<<<<<<< HEAD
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
=======
/** Academic entry workflows using the established FastAPI contracts. */
(function () {
  'use strict';
  let batch = [];
  let students = [];
  const $ = (id) => document.getElementById(id);
  const message = (el, text, kind='info') => { el.className = `data-state state-${kind}`; el.setAttribute('role',kind==='error'?'alert':'status'); el.textContent = text; el.hidden = false; el.style.display='block'; };
  async function init() {
    if (window.Auth.getUser().role === 'STUDENT') { location.replace('/pages/dashboard.html'); return; }
    $('attDateInput').value = new Date().toISOString().slice(0,10);
    setupTabs(); setupForms(); setupUpload();
    $('attDivisionSelect').addEventListener('change',renderStudentOptions);
    await loadOptions();
    window.addEventListener('academicSemesterChanged', loadOptions);
>>>>>>> 30fe354d4d9d61e17c7478d8850ed92ce9151705
  }
  function setupTabs() { document.querySelectorAll('.tab-btn').forEach((btn) => btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((x) => { x.classList.toggle('active', x===btn); x.setAttribute('aria-selected', x===btn ? 'true':'false'); });
    document.querySelectorAll('.tab-panel').forEach((panel) => panel.classList.toggle('active', panel.id===btn.dataset.tab));
  })); }
  async function loadOptions() {
    const status=$('entryLoadStatus'); if(status) message(status,'Loading students and subjects…','loading');
    document.querySelectorAll('#attendanceEntryForm button[type=submit],#quizEntryForm button[type=submit],#assignEntryForm button[type=submit]').forEach((button)=>button.disabled=true);
    try {
      const [response, subjects] = await Promise.all([window.API.getStudents({page:1,page_size:200}),window.API.getSubjectCatalog()]);
      students=response.items||[];
      renderStudentOptions();
      const subjectIds=['attSubjectSelect','quizSubjectSelect','assSubjectSelect'];
      subjectIds.forEach((id)=>{const el=$(id);el.replaceChildren(new Option('Select subject…',''));subjects.forEach((subject)=>el.add(new Option(`${subject.code} — ${subject.name}`,subject.code)));});
      if(status) status.hidden=true;
      document.querySelectorAll('#attendanceEntryForm button[type=submit],#quizEntryForm button[type=submit],#assignEntryForm button[type=submit]').forEach((button)=>button.disabled=false);
    } catch(error) { if(status) message(status,error.message,'error'); }
  }
  function renderStudentOptions() {
    const division=$('attDivisionSelect').value;
    const roster=students.filter((student)=>division==='ALL'||student.division===division);
    const attendance=$('attStudentSelect'); attendance.replaceChildren(new Option('Select student…',''));
    roster.forEach((student)=>attendance.add(new Option(`${student.name} (${student.roll})`,student.id)));
    ['quizStudentSelect','assStudentSelect'].forEach((id)=>{
      const select=$(id);select.replaceChildren(new Option('Select student…',''));
      students.forEach((student)=>select.add(new Option(`${student.name} (${student.roll}) — ${student.division}`,student.id)));
    });
  }
<<<<<<< HEAD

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
=======
  function setupForms() {
    const forms=[
      {id:'attendanceEntryForm',success:'attSuccessMsg',error:'attValError',build:()=>({student_id:$('attStudentSelect').value,subject:$('attSubjectSelect').value,date:$('attDateInput').value,attendance_pct:Number($('attValueInput').value)}),send:window.API.postAttendance,valid:(x)=>x.student_id&&x.subject&&x.date&&Number.isFinite(x.attendance_pct)&&x.attendance_pct>=0&&x.attendance_pct<=100,reset:()=>{$('attValueInput').value='';}},
      {id:'quizEntryForm',success:'quizSuccessMsg',error:'quizErrorMsg',build:()=>({student_id:$('quizStudentSelect').value,subject:$('quizSubjectSelect').value,assessment:$('quizTypeSelect').value,score:Number($('quizScoreInput').value),max:Number($('quizMaxInput').value)}),send:window.API.postAssessments,valid:(x)=>x.student_id&&x.subject&&x.assessment&&x.max>0&&x.score>=0&&x.score<=x.max,reset:()=>{$('quizScoreInput').value='';}},
      {id:'assignEntryForm',success:'assSuccessMsg',error:'assSuccessMsg',build:()=>({student_id:$('assStudentSelect').value,subject:$('assSubjectSelect').value,title:$('assTitleInput').value.trim(),status:$('assStatusSelect').value,score:Number($('assScoreInput').value)}),send:window.API.postAssignments,valid:(x)=>x.student_id&&x.subject&&x.title&&Number.isFinite(x.score)&&x.score>=0&&x.score<=10,reset:()=>{$('assTitleInput').value='';$('assScoreInput').value='';}}
    ];
    forms.forEach((cfg)=>{ const form=$(cfg.id); if(!form)return; form.addEventListener('submit',async(e)=>{e.preventDefault();const err=$(cfg.error),ok=$(cfg.success);err.hidden=true;ok.hidden=true;const payload=cfg.build();if(!cfg.valid(payload)){message(err,'Check required fields and score ranges, then try again.','error');return;}const btn=form.querySelector('[type=submit]');btn.disabled=true;try{const result=await cfg.send(payload);message(ok,result.message||'The server accepted the academic entry.','success');cfg.reset();}catch(error){message(err,error.message||'The record could not be saved.','error');}finally{btn.disabled=false;}}); });
  }
  function setupUpload() {
    const input=$('fileUploadInput'), browse=$('btnBrowseFile'), zone=$('dropZoneBox'), status=$('fileUploadStatus'), preview=$('previewTableContainer');
    const read=(file)=>{ if(!file)return; if(!file.name.toLowerCase().endsWith('.csv')){message(status,'Choose a .csv file. Spreadsheet formats are not supported.','error');return;} const reader=new FileReader(); reader.onerror=()=>message(status,'The selected file could not be read.','error'); reader.onload=()=>{try{batch=parseCsv(String(reader.result));if(!batch.length)throw new Error('The CSV has no data rows.');renderPreview(batch.slice(0,5));preview.hidden=false;preview.style.display="block";message(status,`${batch.length} CSV rows parsed. Review the preview before submitting.`,'info');}catch(error){batch=[];preview.hidden=true;message(status,error.message,'error');}}; reader.readAsText(file);};
    browse.addEventListener('click',()=>input.click()); input.addEventListener('change',()=>read(input.files[0])); zone.addEventListener('dragover',(e)=>{e.preventDefault();}); zone.addEventListener('drop',(e)=>{e.preventDefault();read(e.dataTransfer.files[0]);});
    $('btnDownloadTemplate').addEventListener('click',downloadTemplate); $('btnCancelBatch').addEventListener('click',()=>{batch=[];preview.hidden=true;input.value='';status.hidden=true;});
    $('btnConfirmBatch').addEventListener('click',async(e)=>{const btn=e.currentTarget;btn.disabled=true;try{const res=await window.API.postImports({records:batch});const failed=(res.errors||[]).map((x)=>`Row ${x.row}: ${x.message}`).join(' | ');message(status,[res.message,`${res.rows_ok} accepted; ${res.rows_failed} failed.`,failed].filter(Boolean).join(' '),res.rows_failed?'error':'success');if(!res.rows_failed)preview.hidden=true;}catch(error){message(status,error.message,'error');}finally{btn.disabled=false;}});
  }
  function parseCsv(text) {
    const rows=[];let row=[],cell='',quoted=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'&&quoted&&text[i+1]==='"'){cell+='"';i++;}else if(c==='"'){quoted=!quoted;}else if(c===','&&!quoted){row.push(cell.trim());cell='';}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell.trim());if(row.some(Boolean))rows.push(row);row=[];cell='';}else cell+=c;}if(cell||row.length){row.push(cell.trim());rows.push(row);}if(rows.length<2)throw new Error('CSV must include a header and at least one record.');const headers=rows[0].map((x)=>x.toLowerCase());const required=['roll','attendance','quiz','assignment','backlogs'];required.forEach((h)=>{if(!headers.includes(h))throw new Error(`CSV is missing required “${h}” column.`);});return rows.slice(1).map((r)=>Object.fromEntries(headers.map((h,i)=>[h,r[i]||'']))).map((r,i)=>{if(!r.roll||!r.attendance||!r.quiz||!r.assignment||r.backlogs==='')throw new Error(`Row ${i+2} is missing required data.`);return {roll:r.roll,name:r.name||null,division:r.division||null,attendance:r.attendance,quiz:r.quiz,assignment:r.assignment,backlogs:r.backlogs,outcome:r.outcome||null};});
  }
  function renderPreview(rows) { $('previewTableBody').innerHTML=rows.map((r)=>`<tr><td>${window.Utils.escapeHtml(r.roll)}</td><td>${window.Utils.escapeHtml(r.name||'')}</td><td>${window.Utils.escapeHtml(r.division||'')}</td><td>${window.Utils.escapeHtml(r.attendance)}%</td><td>${window.Utils.escapeHtml(r.quiz)}</td><td>${window.Utils.escapeHtml(r.assignment)}%</td><td>${window.Utils.escapeHtml(r.backlogs)}</td></tr>`).join(''); }
  function downloadTemplate() { const csv='roll,name,division,attendance,quiz,assignment,backlogs,outcome\n221101,Sample Student,SEDA-A,75,65,80,0,\n';const url=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));const a=document.createElement('a');a.href=url;a.download='student-academic-template.csv';a.click();URL.revokeObjectURL(url); }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
>>>>>>> 30fe354d4d9d61e17c7478d8850ed92ce9151705
