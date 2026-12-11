/** Student directory backed by the API client in both live and explicit demo modes. */
(function () {
  'use strict';

  const PAGE_SIZE = 10;
  const params = new URLSearchParams(window.location.search);
  let page = 1;
  let sort = params.get('sort') || 'roll';
  let order = params.get('order') || 'asc';
  let currentItems = [];
  let total = 0;
  let totalPages = 1;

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
    if (subjectHelp) {
      subjectHelp.textContent = demo
        ? 'Filter uses the sample subject breakdown.'
        : 'Subject filtering is unavailable: GET /students has no subject filter or cohort subject summary.';
    }

    if (!demo && filters.subject !== 'ALL') {
      filters.subject = 'ALL';
      subjectSelect.value = 'ALL';
    }

    setState('Loading student records\u2026', 'loading');
    field('tableRecordCount').textContent = 'Loading records\u2026';

    try {
      const response = await window.API.getStudents({
        q: filters.q,
        division: filters.division,
        risk: filters.risk,
        page: demo && filters.subject !== 'ALL' ? 1 : page,
        page_size: demo && filters.subject !== 'ALL' ? 200 : PAGE_SIZE,
        sort,
        order
      });
      let items = response.items || [];
      total = response.total || 0;
      totalPages = Math.max(1, response.total_pages || 1);
      page = Math.min(page, totalPages);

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
      renderPagination();
      updateSortIndicators();
    } catch (error) {
      currentItems = [];
      total = 0;
      setState(error.message || 'Student records could not be loaded.', 'error');
      renderPagination();
    }
  }

  function renderRows(items) {
    const tbody = field('studentsTableBody');
    if (!items.length) {
      setState('No students match these filters. Change a filter or reset the search.', 'empty');
      return;
    }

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
      </tr>
    `).join('');
  }

  function renderPagination() {
    const start = total ? (page - 1) * PAGE_SIZE + 1 : 0;
    const end = total ? Math.min(start + currentItems.length - 1, total) : 0;
    field('paginationSummary').textContent = `Showing ${start}\u2013${end} of ${total} students`;
    field('pageIndicator').textContent = `Page ${total ? page : 0} of ${total ? totalPages : 0}`;
    field('btnPrevPage').disabled = page <= 1 || !total;
    field('btnNextPage').disabled = page >= totalPages || !total;
    field('tableRecordCount').textContent = `${total} matching records`;
  }

  function updateSortIndicators() {
    ['Roll', 'Name', 'Risk', 'Att', 'Quiz', 'Backlogs'].forEach((column) => {
      const indicator = field(`sort${column}`);
      if (indicator) indicator.textContent = '';
      const button = indicator && indicator.closest('button');
      const th = button && button.closest('th');
      if (th) th.setAttribute('aria-sort', 'none');
    });
    const indicator = field(`sort${sort[0].toUpperCase()}${sort.slice(1)}`);
    if (indicator) {
      indicator.textContent = order === 'asc' ? '\u25B2' : '\u25BC';
      const button = indicator.closest('button');
      const th = button && button.closest('th');
      if (th) th.setAttribute('aria-sort', order === 'asc' ? 'ascending' : 'descending');
    }
  }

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

    field('filterForm').addEventListener('submit', (event) => { event.preventDefault(); page = 1; loadStudents(); });
    field('searchInput').addEventListener('input', window.Utils.debounce(() => { page = 1; loadStudents(); }, 250));
    ['divisionSelect', 'riskSelect', 'subjectSelect'].forEach((id) => field(id).addEventListener('change', () => { page = 1; loadStudents(); }));
    field('btnResetFilters').addEventListener('click', () => {
      field('searchInput').value = '';
      field('divisionSelect').value = 'ALL';
      field('riskSelect').value = 'ALL';
      field('subjectSelect').value = 'ALL';
      sort = 'roll'; order = 'asc'; page = 1;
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

    loadStudents();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();