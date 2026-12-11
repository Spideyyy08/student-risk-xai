<<<<<<< HEAD
/**
 * Students Directory Page Controller (Live Backend Pagination & Sorting)
 */
(function() {
=======
/** Student directory backed by the API client in both live and explicit demo modes. */
(function () {
>>>>>>> 30fe354d4d9d61e17c7478d8850ed92ce9151705
  'use strict';

  const PAGE_SIZE = 10;
  const params = new URLSearchParams(window.location.search);
  let page = 1;
  let sort = params.get('sort') || 'roll';
  let order = params.get('order') || 'asc';
  let currentItems = [];
  let total = 0;
  let totalPages = 1;

<<<<<<< HEAD
  const urlParams = new URLSearchParams(window.location.search);
  const initialRisk = urlParams.get('risk') || 'ALL';
  const initialDiv = urlParams.get('division') || 'ALL';

  async function loadStudents() {
    const q = document.getElementById('searchInput').value.trim();
    const division = document.getElementById('divisionSelect').value;
    const risk = document.getElementById('riskSelect').value;
    const semester = sessionStorage.getItem('academic_semester') || 'sem5';
=======
  const field = (id) => document.getElementById(id);
  const getFilters = () => ({
    q: field('searchInput').value.trim(),
    division: field('divisionSelect').value,
    risk: field('riskSelect').value,
    subject: field('subjectSelect').value
  });

  function setState(message, kind = 'info') {
    const body = field('studentsTableBody');
    body.innerHTML = `<tr><td colspan="10" class="state-${kind}" role="${kind === 'error' ? 'alert' : 'status'}">${window.Utils.escapeHtml(message)}</td></tr>`;
  }

  async function loadStudents() {
    const filters = getFilters();
    const demo = window.Auth.getUser().mode === 'demo';
    const subjectSelect = field('subjectSelect');
    const subjectHelp = field('subjectFilterHelp');
    subjectSelect.disabled = !demo;
    subjectHelp.textContent = demo
      ? 'Filter uses the sample subject breakdown.'
      : 'Subject filtering is unavailable: GET /students has no subject filter or cohort subject summary.';
>>>>>>> 30fe354d4d9d61e17c7478d8850ed92ce9151705

    if (!demo && filters.subject !== 'ALL') {
      filters.subject = 'ALL';
      subjectSelect.value = 'ALL';
    }

    setState('Loading student records…', 'loading');
    field('tableRecordCount').textContent = 'Loading records…';

    try {
<<<<<<< HEAD
      const data = await window.API.getStudents({
        q,
        division,
        risk,
        semester,
        page: currentPage,
        page_size: pageSize,
        sort: currentSort.field,
        order: currentSort.direction
=======
      const response = await window.API.getStudents({
        q: filters.q,
        division: filters.division,
        risk: filters.risk,
        page: demo && filters.subject !== 'ALL' ? 1 : page,
        page_size: demo && filters.subject !== 'ALL' ? 200 : PAGE_SIZE,
        sort,
        order
>>>>>>> 30fe354d4d9d61e17c7478d8850ed92ce9151705
      });
      let items = response.items || [];
      total = response.total || 0;
      totalPages = Math.max(1, response.total_pages || 1);
      page = Math.min(page, totalPages);

<<<<<<< HEAD
      const items = data.items || [];
      const total = data.total || 0;
      const totalPages = data.total_pages || 1;
      const startIndex = (currentPage - 1) * pageSize;

      renderTableRows(items);
      renderPagination(total, totalPages, startIndex, items.length);
      updateSortIndicators();
    } catch (err) {
      console.error('Error loading students:', err);
      tbody.innerHTML = `<tr><td colspan="10" class="state-error">${window.Utils.escapeHtml(err.message || 'Failed to load student records.')}</td></tr>`;
=======
      if (demo && filters.subject !== 'ALL') {
        const subjectResults = await Promise.all(items.map(async (student) => ({
          student,
          subjects: await window.API.getSubjects(student.id)
        })));
        items = subjectResults.filter(({ subjects }) => subjects.some((subject) => subject.subject_code === filters.subject || subject.subject_short === filters.subject)).map(({ student }) => student);
        total = items.length;
        totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
        page = Math.min(page, totalPages);
        items = items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
      }

      currentItems = items;
      renderRows(items);
      renderPagination(response);
      updateSortIndicators();
    } catch (error) {
      currentItems = [];
      total = 0;
      setState(error.message || 'Student records could not be loaded.', 'error');
      renderPagination({ total: 0, page: 1, total_pages: 1 });
>>>>>>> 30fe354d4d9d61e17c7478d8850ed92ce9151705
    }
  }

  function renderRows(items) {
    const tbody = field('studentsTableBody');
    if (!items.length) {
      setState('No students match these filters. Change a filter or reset the search.', 'empty');
      return;
    }

<<<<<<< HEAD
    tbody.innerHTML = students.map(st => `
      <tr>
        <td class="col-num">${window.Utils.escapeHtml(st.roll)}</td>
        <td><strong>${window.Utils.escapeHtml(st.name)}</strong></td>
        <td>${window.Utils.escapeHtml(st.division)}</td>
        <td>${window.Utils.renderRiskBadge(st.risk_level)}</td>
        <td class="col-num">${st.attendance_pct}%</td>
        <td class="col-num">${st.quiz_avg}/100</td>
        <td class="col-num">${st.assignment_pct}%</td>
        <td class="col-num">${st.internal_marks}/30</td>
        <td class="col-num">${st.backlogs}</td>
        <td>
          <a href="/pages/student-detail.html?id=${encodeURIComponent(st.id)}" class="btn btn-secondary btn-sm">
            View Profile
          </a>
        </td>
=======
    tbody.innerHTML = items.map((student) => `
      <tr>
        <td class="col-num" data-label="Roll number">${window.Utils.escapeHtml(student.roll)}</td>
        <td data-label="Student"><strong>${window.Utils.escapeHtml(student.name)}</strong><span class="student-code">${window.Utils.escapeHtml(student.id)}</span></td>
        <td data-label="Division">${window.Utils.escapeHtml(student.division)}</td>
        <td data-label="Risk">${window.Utils.renderRiskBadge(student.risk_level)}</td>
        <td class="col-num" data-label="Attendance">${Number(student.attendance_pct)}%</td>
        <td class="col-num" data-label="Quiz average">${Number(student.quiz_avg)}/100</td>
        <td class="col-num" data-label="Assignments">${Number(student.assignment_pct)}%</td>
        <td class="col-num" data-label="Internal marks">${Number(student.internal_marks)}/30</td>
        <td class="col-num" data-label="Backlogs">${Number(student.backlogs)}</td>
        <td data-label="Action"><a href="/pages/student-detail.html?id=${encodeURIComponent(student.id)}" class="btn btn-secondary btn-sm">View profile</a></td>
>>>>>>> 30fe354d4d9d61e17c7478d8850ed92ce9151705
      </tr>
    `).join('');
  }

  function renderPagination(response) {
    const start = total ? (page - 1) * PAGE_SIZE + 1 : 0;
    const end = total ? Math.min(start + currentItems.length - 1, total) : 0;
    field('paginationSummary').textContent = `Showing ${start}–${end} of ${total} students`;
    field('pageIndicator').textContent = `Page ${total ? page : 0} of ${total ? totalPages : 0}`;
    field('btnPrevPage').disabled = page <= 1 || !total;
    field('btnNextPage').disabled = page >= totalPages || !total;
    field('tableRecordCount').textContent = `${total} matching records`;
  }

  function updateSortIndicators() {
    ['Roll', 'Name', 'Risk'].forEach((column) => {
      const indicator = field(`sort${column}`);
      if (indicator) indicator.textContent = '';
      const button = indicator && indicator.closest('button');
      const th = button && button.closest('th');
      if (th) th.setAttribute('aria-sort', 'none');
    });
    const indicator = field(`sort${sort[0].toUpperCase()}${sort.slice(1)}`);
    if (indicator) { indicator.textContent = order === 'asc' ? '▲' : '▼'; const button=indicator.closest('button'); const th=button && button.closest('th'); if(th) th.setAttribute('aria-sort',order==='asc'?'ascending':'descending'); }
  }

<<<<<<< HEAD
    const activeMap = {
      roll: 'sortRoll',
      name: 'sortName',
      risk: 'sortRisk',
      att: 'sortAtt',
      quiz: 'sortQuiz',
      backlogs: 'sortBacklogs'
    };

    const targetId = activeMap[currentSort.field];
    if (targetId) {
      const el = document.getElementById(targetId);
      if (el) {
        el.textContent = currentSort.direction === 'asc' ? '\u25B2' : '\u25BC';
=======
  async function downloadCsv() {
    const button = field('btnExportStudentsCsv');
    button.disabled = true;
    try {
      const filters = getFilters();
      const response = await window.API.getStudents({ q: filters.q, division: filters.division, risk: filters.risk, page: 1, page_size: 200, sort, order });
      let exportItems = [...(response.items || [])];
      for (let exportPage = 2; exportPage <= (response.total_pages || 1); exportPage += 1) {
        const next = await window.API.getStudents({ q: filters.q, division: filters.division, risk: filters.risk, page: exportPage, page_size: 200, sort, order });
        exportItems.push(...(next.items || []));
>>>>>>> 30fe354d4d9d61e17c7478d8850ed92ce9151705
      }
      if (window.Auth.getUser().mode === 'demo' && filters.subject !== 'ALL') {
        const matched = await Promise.all(exportItems.map(async (student) => ({ student, subjects: await window.API.getSubjects(student.id) })));
        exportItems = matched.filter(({ subjects }) => subjects.some((subject) => subject.subject_code === filters.subject || subject.subject_short === filters.subject)).map(({ student }) => student);
      }
      const headers = ['Student ID', 'Roll', 'Name', 'Division', 'Semester', 'Risk', 'Attendance %', 'Quiz average', 'Assignment %', 'Internal marks', 'Practical marks', 'Backlogs'];
      const rows = exportItems.map((student) => [student.id, student.roll, student.name, student.division, response.semester, student.risk_level, student.attendance_pct, student.quiz_avg, student.assignment_pct, student.internal_marks, student.practical_marks, student.backlogs]);
      const csv = [headers, ...rows].map((row) => row.map((value) => `"${String(value ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `student-cohort-${response.semester || 'current'}.csv`;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setState(`CSV export failed: ${error.message}`, 'error');
    } finally {
      button.disabled = false;
    }
  }

  function init() {
    const dataQualityNotice = document.getElementById('studentDataQualityNotice');
    if (dataQualityNotice && window.Auth) dataQualityNotice.hidden = window.Auth.getUser().mode === 'demo';
    field('searchInput').value = params.get('q') || '';
    field('divisionSelect').value = params.get('division') || 'ALL';
    field('riskSelect').value = params.get('risk') || 'ALL';
    field('subjectSelect').value = 'ALL';

<<<<<<< HEAD
    if (initialRisk !== 'ALL') document.getElementById('riskSelect').value = initialRisk;
    if (initialDiv !== 'ALL') document.getElementById('divisionSelect').value = initialDiv;

    let modDiv = null, modRisk = null, modSub = null;
    if (window.ModernSelect) {
      modDiv = new window.ModernSelect(document.getElementById('divisionSelect'));
      modRisk = new window.ModernSelect(document.getElementById('riskSelect'));
      modSub = new window.ModernSelect(document.getElementById('subjectSelect'));
    }

    ['divisionSelect', 'riskSelect', 'subjectSelect'].forEach(id => {
      document.getElementById(id).addEventListener('change', () => {
        currentPage = 1;
        loadStudents();
      });
    });

    document.getElementById('searchInput').addEventListener('input', window.Utils.debounce(() => {
      currentPage = 1;
      loadStudents();
    }, 250));

    filterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      currentPage = 1;
=======
    field('filterForm').addEventListener('submit', (event) => { event.preventDefault(); page = 1; loadStudents(); });
    field('searchInput').addEventListener('input', window.Utils.debounce(() => { page = 1; loadStudents(); }, 250));
    ['divisionSelect', 'riskSelect', 'subjectSelect'].forEach((id) => field(id).addEventListener('change', () => { page = 1; loadStudents(); }));
    field('btnResetFilters').addEventListener('click', () => {
      field('searchInput').value = '';
      field('divisionSelect').value = 'ALL';
      field('riskSelect').value = 'ALL';
      field('subjectSelect').value = 'ALL';
      sort = 'roll'; order = 'asc'; page = 1;
>>>>>>> 30fe354d4d9d61e17c7478d8850ed92ce9151705
      loadStudents();
    });
    field('btnPrevPage').addEventListener('click', () => { if (page > 1) { page -= 1; loadStudents(); } });
    field('btnNextPage').addEventListener('click', () => { if (page < totalPages) { page += 1; loadStudents(); } });
    field('btnExportStudentsCsv').addEventListener('click', downloadCsv);
    window.addEventListener('academicSemesterChanged', () => { page = 1; loadStudents(); });
    document.querySelectorAll('#studentsTable [data-sort]').forEach((heading) => heading.addEventListener('click', () => {
      const selectedSort = heading.dataset.sort;
      if (sort === selectedSort) order = order === 'asc' ? 'desc' : 'asc';
      else { sort = selectedSort; order = 'asc'; }
      page = 1;
      loadStudents();
    }));

<<<<<<< HEAD
    prevBtn.addEventListener('click', () => {
      if (currentPage > 1) {
        currentPage--;
        loadStudents();
      }
    });

    nextBtn.addEventListener('click', () => {
      currentPage++;
      loadStudents();
    });

    const btnExport = document.getElementById('btnExportStudentsCsv');
    if (btnExport) {
      btnExport.addEventListener('click', async () => {
        const sem = sessionStorage.getItem('academic_semester') || 'sem5';
        const q = document.getElementById('searchInput').value.trim();
        const division = document.getElementById('divisionSelect').value;
        const risk = document.getElementById('riskSelect').value;
        try {
          const data = await window.API.getStudents({
            q, division, risk, semester: sem, page: 1, page_size: 200,
            sort: currentSort.field, order: currentSort.direction
          });
          const students = data.items || [];
          let csv = 'Roll_No,Student_Name,Division,Semester,Risk_Level,Attendance_Pct,Quiz_Average,Assignment_Pct,Internal_Marks,Backlogs\n';
          students.forEach(s => {
            csv += `${s.roll},"${s.name}",${s.division},"${s.semester}",${s.risk_level},${s.attendance_pct},${s.quiz_avg},${s.assignment_pct},${s.internal_marks},${s.backlogs}\n`;
          });
          const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `vit_students_cohort_${sem}.csv`;
          a.click();
          URL.revokeObjectURL(url);
        } catch (err) {
          alert(err.message || 'Failed to export CSV.');
        }
      });
    }

    document.querySelectorAll('#studentsTable th.sortable').forEach(th => {
      th.addEventListener('click', () => {
        const field = th.dataset.sort;
        if (currentSort.field === field) {
          currentSort.direction = currentSort.direction === 'asc' ? 'desc' : 'asc';
        } else {
          currentSort.field = field;
          currentSort.direction = 'asc';
        }
        currentPage = 1;
        loadStudents();
      });
    });

    window.addEventListener('academicSemesterChanged', () => {
      currentPage = 1;
      loadStudents();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setupEvents();
      loadStudents();
    });
  } else {
    setupEvents();
    loadStudents();
  }
})();
=======
    loadStudents();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
>>>>>>> 30fe354d4d9d61e17c7478d8850ed92ce9151705
