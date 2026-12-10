/**
 * Frontend Controller for Pre-Trained Logistic Regression v2 Predictor
 */
(function(window, document) {
  'use strict';

  const FEATURE_KEYS = [
    'course_load', 'attendance_rate', 'attendance_trend',
    'test_average', 'recent_test_average', 'test_score_trend',
    'quiz_average', 'recent_quiz_average', 'quiz_score_trend',
    'practical_average', 'assignment_completion_rate', 'recent_submission_rate',
    'submission_trend', 'lms_logins_past_30_days', 'avg_session_duration_minutes',
    'forum_participation_count', 'video_completion_rate',
    'recent_academic_average', 'overall_performance_trend'
  ];

  const INT_FIELDS = new Set(['course_load', 'lms_logins_past_30_days', 'forum_participation_count']);

  // Real sample rows from student_academic_risk_dataset_v2.csv
  const PRESETS = {
    HIGH: {
      course_load: 7, attendance_rate: 0.2093, attendance_trend: 0.3565,
      test_average: 36.65, recent_test_average: 40.3, test_score_trend: 10.93,
      quiz_average: 34.57, recent_quiz_average: 32.49, quiz_score_trend: -4.16,
      practical_average: 50.45, assignment_completion_rate: 0.0, recent_submission_rate: 0.0,
      submission_trend: 0.0, lms_logins_past_30_days: 9, avg_session_duration_minutes: 30,
      forum_participation_count: 2, video_completion_rate: 0.0433,
      recent_academic_average: 42.82, overall_performance_trend: 7.48
    },
    MEDIUM: {
      course_load: 5, attendance_rate: 0.3846, attendance_trend: -0.1737,
      test_average: 53.18, recent_test_average: 53.65, test_score_trend: 1.41,
      quiz_average: 60.67, recent_quiz_average: 69.2, quiz_score_trend: 17.06,
      practical_average: 68.19, assignment_completion_rate: 0.6667, recent_submission_rate: 1.0,
      submission_trend: 0.6667, lms_logins_past_30_days: 15, avg_session_duration_minutes: 31,
      forum_participation_count: 0, video_completion_rate: 0.6196,
      recent_academic_average: 63.41, overall_performance_trend: 5.34
    },
    LOW: {
      course_load: 6, attendance_rate: 0.7857, attendance_trend: 0.1854,
      test_average: 85.95, recent_test_average: 81.64, test_score_trend: -12.95,
      quiz_average: 83.98, recent_quiz_average: 95.64, quiz_score_trend: 23.31,
      practical_average: 66.63, assignment_completion_rate: 0.6667, recent_submission_rate: 0.6667,
      submission_trend: 0.0, lms_logins_past_30_days: 23, avg_session_duration_minutes: 66,
      forum_participation_count: 1, video_completion_rate: 0.8332,
      recent_academic_average: 78.43, overall_performance_trend: -5.17
    }
  };

  let probChart = null;
  let parsedBatchRows = [];
  let batchPredictedRows = [];

  function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const panels = document.querySelectorAll('.tab-panel');
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        tabBtns.forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        panels.forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        const target = document.getElementById(btn.dataset.tab);
        if (target) target.classList.add('active');
      });
    });
  }

  function applyPreset(presetKey) {
    const data = PRESETS[presetKey];
    if (!data) return;
    FEATURE_KEYS.forEach(k => {
      const el = document.getElementById(`f_${k}`);
      if (el) el.value = data[k];
    });
  }

  async function checkServiceHealth() {
    const dot = document.getElementById('mlServiceDot');
    const text = document.getElementById('mlServiceStatusText');
    try {
      const h = await window.API.getSystemHealth();
      const ml = h.ml_service || {};
      if (ml.reachable && ml.model_loaded) {
        dot.className = 'status-dot ok';
        text.textContent = `Connected: ${ml.model_name} (${ml.n_features} features)`;
      } else {
        dot.className = 'status-dot err';
        text.textContent = 'ML Service unreachable on :8001 (start uvicorn ml_service.app:app --port 8001)';
      }
    } catch (err) {
      dot.className = 'status-dot err';
      text.textContent = 'Backend health check failed';
    }
  }

  async function initStaffFeatures() {
    const user = window.Auth ? window.Auth.getUser() : { role: 'TEACHER' };
    if (user.role === 'STUDENT') {
      const batchTabBtn = document.getElementById('tabBtnBatch');
      if (batchTabBtn) batchTabBtn.style.display = 'none';
      return;
    }

    const saveSection = document.getElementById('saveToDbSection');
    const chkSave = document.getElementById('chkSaveToDb');
    const selectWrap = document.getElementById('saveStudentSelectWrap');
    const studentSelect = document.getElementById('targetStudentSelect');

    if (saveSection) saveSection.style.display = 'block';
    if (chkSave && selectWrap) {
      chkSave.addEventListener('change', () => {
        selectWrap.style.display = chkSave.checked ? 'block' : 'none';
      });
    }

    if (studentSelect) {
      try {
        const res = await window.API.getStudents({ page_size: 200 });
        const items = res.items || [];
        studentSelect.innerHTML = '<option value="">Select student...</option>' +
          items.map(s => `<option value="${window.Utils.escapeHtml(s.id)}">${window.Utils.escapeHtml(s.name)} (${window.Utils.escapeHtml(s.roll)} - ${window.Utils.escapeHtml(s.division)})</option>`).join('');
      } catch (err) {
        console.warn('Could not load student list:', err);
      }
    }
  }

  function renderPredictionResult(res) {
    document.getElementById('resultEmptyState').style.display = 'none';
    document.getElementById('resultContent').style.display = 'block';
    document.getElementById('resultModelSubtitle').textContent = `Model: ${res.model_name}`;

    document.getElementById('resultBadgeWrap').innerHTML = window.Utils.renderRiskBadge(res.risk_level);
    document.getElementById('resultConfidence').textContent = `Confidence: ${(res.confidence * 100).toFixed(1)}%`;

    const savedNote = document.getElementById('resultSavedNote');
    if (res.saved_to_db) {
      savedNote.textContent = `Saved to database (Prediction ID #${res.prediction_id})`;
      savedNote.style.display = 'block';
    } else {
      savedNote.style.display = 'none';
    }

    const probs = res.probabilities || {};
    const pLow = Number(probs['Low Risk'] || 0) * 100;
    const pMed = Number(probs['Medium Risk'] || 0) * 100;
    const pHigh = Number(probs['High Risk'] || 0) * 100;

    document.getElementById('barLowRisk').style.width = `${pLow.toFixed(1)}%`;
    document.getElementById('valLowRisk').textContent = `${pLow.toFixed(1)}%`;
    document.getElementById('barMedRisk').style.width = `${pMed.toFixed(1)}%`;
    document.getElementById('valMedRisk').textContent = `${pMed.toFixed(1)}%`;
    document.getElementById('barHighRisk').style.width = `${pHigh.toFixed(1)}%`;
    document.getElementById('valHighRisk').textContent = `${pHigh.toFixed(1)}%`;

    if (window.Chart) {
      const ctx = document.getElementById('riskProbChart').getContext('2d');
      if (probChart) probChart.destroy();
      probChart = new window.Chart(ctx, {
        type: 'bar',
        data: {
          labels: ['Low Risk', 'Medium Risk', 'High Risk'],
          datasets: [{
            label: 'Probability (%)',
            data: [Number(pLow.toFixed(2)), Number(pMed.toFixed(2)), Number(pHigh.toFixed(2))],
            backgroundColor: ['#2F7D5B', '#B7791F', '#B03A3A'],
            borderRadius: 4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            y: { beginAtZero: true, max: 100, ticks: { callback: v => `${v}%` } }
          }
        }
      });
    }
  }

  function handleSingleSubmit() {
    const form = document.getElementById('predictV2Form');
    const errBox = document.getElementById('predictError');
    const btn = document.getElementById('btnRunPredict');
    const loading = document.getElementById('predictLoading');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errBox.style.display = 'none';
      errBox.textContent = '';

      const payload = {};
      for (const k of FEATURE_KEYS) {
        const el = document.getElementById(`f_${k}`);
        const val = el ? el.value.trim() : '';
        if (val === '' || isNaN(Number(val))) {
          errBox.textContent = `Please enter a valid number for ${k}.`;
          errBox.style.display = 'block';
          return;
        }
        payload[k] = INT_FIELDS.has(k) ? parseInt(val, 10) : parseFloat(val);
      }

      const chkSave = document.getElementById('chkSaveToDb');
      if (chkSave && chkSave.checked) {
        const stId = document.getElementById('targetStudentSelect').value;
        if (!stId) {
          errBox.textContent = 'Please select a target student to save the prediction.';
          errBox.style.display = 'block';
          return;
        }
        payload.save_to_db = true;
        payload.student_id = stId;
        payload.semester = sessionStorage.getItem('academic_semester') || 'sem5';
      }

      btn.disabled = true;
      loading.classList.add('visible');

      try {
        const res = await window.API.predictV2(payload);
        renderPredictionResult(res);
      } catch (err) {
        errBox.textContent = err.message || 'Prediction request failed.';
        errBox.style.display = 'block';
      } finally {
        btn.disabled = false;
        loading.classList.remove('visible');
      }
    });
  }

  function parseCsvText(text) {
    const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
    if (lines.length < 2) throw new Error('CSV must include a header row and at least 1 data row.');
    const headers = lines[0].split(',').map(h => h.trim());
    const missing = FEATURE_KEYS.filter(f => !headers.includes(f));
    if (missing.length > 0) {
      throw new Error(`CSV is missing required feature columns: ${missing.join(', ')}`);
    }

    const rows = [];
    for (let i = 1; i < lines.length; i++) {
      const vals = lines[i].split(',');
      if (vals.length < headers.length) continue;
      const raw = {};
      headers.forEach((h, idx) => { raw[h] = (vals[idx] || '').trim(); });

      const features = {};
      for (const k of FEATURE_KEYS) {
        const num = Number(raw[k]);
        if (raw[k] === '' || isNaN(num)) {
          throw new Error(`Row ${i + 1}: invalid value '${raw[k]}' for '${k}'.`);
        }
        features[k] = INT_FIELDS.has(k) ? parseInt(raw[k], 10) : num;
      }

      rows.push({
        student_id: raw.student_id || `Row_${i}`,
        actual_label: raw.risk_level || null,
        features
      });
    }
    return rows;
  }

  function initBatchTab() {
    const dropZone = document.getElementById('batchDropZone');
    const fileInput = document.getElementById('batchCsvInput');
    const browseBtn = document.getElementById('btnBrowseBatchCsv');
    const statusEl = document.getElementById('batchFileStatus');
    const errEl = document.getElementById('batchError');
    const actionRow = document.getElementById('batchActionRow');
    const runBtn = document.getElementById('btnRunBatchPredict');

    document.getElementById('btnDownloadV2Template').addEventListener('click', () => {
      const header = ['student_id', ...FEATURE_KEYS].join(',');
      const sample = ['SYN0001', ...FEATURE_KEYS.map(k => PRESETS.HIGH[k])].join(',');
      const blob = new Blob([`${header}\n${sample}\n`], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'v2_prediction_template.csv';
      a.click();
      URL.revokeObjectURL(url);
    });

    function handleFile(file) {
      errEl.style.display = 'none';
      statusEl.style.display = 'none';
      actionRow.style.display = 'none';
      document.getElementById('batchResultsSection').style.display = 'none';

      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          parsedBatchRows = parseCsvText(ev.target.result);
          statusEl.textContent = `Loaded '${file.name}': ${parsedBatchRows.length} student record(s) ready for prediction.`;
          statusEl.style.display = 'block';
          actionRow.style.display = 'flex';
        } catch (err) {
          errEl.textContent = err.message;
          errEl.style.display = 'block';
        }
      };
      reader.readAsText(file);
    }

    browseBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => {
      if (e.target.files[0]) handleFile(e.target.files[0]);
    });
    dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('dragover'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
    dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
      if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
    });

    runBtn.addEventListener('click', async () => {
      if (parsedBatchRows.length === 0) return;
      errEl.style.display = 'none';
      runBtn.disabled = true;
      runBtn.textContent = 'Running Batch Prediction...';

      try {
        // Chunk into batches of 500 to support large CSVs (up to 1000 per API call)
        const allPreds = [];
        for (let i = 0; i < parsedBatchRows.length; i += 500) {
          const chunk = parsedBatchRows.slice(i, i + 500).map(r => r.features);
          const res = await window.API.predictBatchV2(chunk);
          allPreds.push(...(res.predictions || []));
        }

        batchPredictedRows = parsedBatchRows.map((row, idx) => ({
          ...row,
          prediction: allPreds[idx]
        }));

        renderBatchResults(batchPredictedRows);
      } catch (err) {
        errEl.textContent = err.message || 'Batch prediction failed.';
        errEl.style.display = 'block';
      } finally {
        runBtn.disabled = false;
        runBtn.textContent = 'Run Batch Prediction';
      }
    });

    document.getElementById('btnExportBatchResults').addEventListener('click', () => {
      if (batchPredictedRows.length === 0) return;
      const lines = ['student_id,predicted_risk,confidence,p_high,p_medium,p_low,actual_risk'];
      batchPredictedRows.forEach(r => {
        const p = r.prediction;
        const pr = p.probabilities || {};
        lines.push([
          r.student_id,
          p.risk_level,
          p.confidence,
          pr['High Risk'] || 0,
          pr['Medium Risk'] || 0,
          pr['Low Risk'] || 0,
          r.actual_label || ''
        ].join(','));
      });
      const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'v2_batch_predictions.csv';
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  function renderBatchResults(rows) {
    document.getElementById('batchResultsSection').style.display = 'block';
    const high = rows.filter(r => r.prediction.risk_level === 'High Risk').length;
    const med = rows.filter(r => r.prediction.risk_level === 'Medium Risk').length;
    const low = rows.filter(r => r.prediction.risk_level === 'Low Risk').length;

    document.getElementById('bTotal').textContent = rows.length;
    document.getElementById('bHigh').textContent = high;
    document.getElementById('bMed').textContent = med;
    document.getElementById('bLow').textContent = low;

    const withActual = rows.filter(r => r.actual_label);
    if (withActual.length > 0) {
      const matched = withActual.filter(r => r.actual_label === r.prediction.risk_level).length;
      const acc = ((matched / withActual.length) * 100).toFixed(1);
      document.getElementById('batchAccuracyNote').textContent =
        `Matched ground-truth labels: ${matched}/${withActual.length} (${acc}%) — showing first ${Math.min(50, rows.length)} rows`;
    } else {
      document.getElementById('batchAccuracyNote').textContent =
        `Showing first ${Math.min(50, rows.length)} of ${rows.length} rows`;
    }

    const tbody = document.getElementById('batchResultsBody');
    tbody.innerHTML = rows.slice(0, 50).map(r => {
      const p = r.prediction;
      const pr = p.probabilities || {};
      return `
        <tr>
          <td class="mono">${window.Utils.escapeHtml(r.student_id)}</td>
          <td>${window.Utils.renderRiskBadge(p.risk_level)}</td>
          <td class="text-right">${(p.confidence * 100).toFixed(1)}%</td>
          <td class="text-right">${((pr['High Risk'] || 0) * 100).toFixed(1)}%</td>
          <td class="text-right">${((pr['Medium Risk'] || 0) * 100).toFixed(1)}%</td>
          <td class="text-right">${((pr['Low Risk'] || 0) * 100).toFixed(1)}%</td>
          <td>${r.actual_label ? window.Utils.renderRiskBadge(r.actual_label) : '<span class="text-muted">-</span>'}</td>
        </tr>
      `;
    }).join('');
  }

  document.addEventListener('DOMContentLoaded', () => {
    initTabs();
    applyPreset('HIGH');
    checkServiceHealth();
    initStaffFeatures();
    handleSingleSubmit();
    initBatchTab();

    document.getElementById('btnPresetHigh').addEventListener('click', () => applyPreset('HIGH'));
    document.getElementById('btnPresetMedium').addEventListener('click', () => applyPreset('MEDIUM'));
    document.getElementById('btnPresetLow').addEventListener('click', () => applyPreset('LOW'));
  });
})(window, document);