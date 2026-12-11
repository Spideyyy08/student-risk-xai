/**
 * Chart.js Integration Module
 * Shared Chart.js styles for restrained academic monitoring visuals.
 */
(function(window) {
  'use strict';

  const cssToken = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const PALETTE = {
    ink: cssToken('--chart-ink'), inkLight: cssToken('--chart-ink-light'), chartSecondary: cssToken('--chart-secondary'),
    riskLow: cssToken('--risk-low'), riskMedium: cssToken('--risk-medium'), riskHigh: cssToken('--risk-high'),
    grid: cssToken('--chart-grid'), text: cssToken('--text'), textMuted: cssToken('--text-muted'),
    tooltip: cssToken('--chart-tooltip'), inkFill: cssToken('--chart-ink-fill'), highFill: cssToken('--chart-high-fill')
  };

  const chartInstances = {};

  function destroyExisting(canvasId) {
    if (chartInstances[canvasId]) {
      chartInstances[canvasId].destroy();
      delete chartInstances[canvasId];
    }
  }

  /**
   * 1. Stacked Bar Chart: Risk distribution by division
   * Supports both count mode and percentage mode
   */
  function renderStackedDivisionChart(canvasId, divisions, asPercentage = false) {
    if (!window.Chart) return;
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    destroyExisting(canvasId);

    const labels = divisions.map(d => d.division);

    let lowData, medData, highData;
    if (asPercentage) {
      lowData = divisions.map(d => Math.round((d.low / d.total) * 100));
      medData = divisions.map(d => Math.round((d.medium / d.total) * 100));
      highData = divisions.map(d => Math.round((d.high / d.total) * 100));
    } else {
      lowData = divisions.map(d => d.low);
      medData = divisions.map(d => d.medium);
      highData = divisions.map(d => d.high);
    }

    chartInstances[canvasId] = new window.Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Low Risk',
            data: lowData,
            backgroundColor: PALETTE.riskLow,
            borderRadius: 0,
            maxBarThickness: 36
          },
          {
            label: 'Medium Risk',
            data: medData,
            backgroundColor: PALETTE.riskMedium,
            borderRadius: 0,
            maxBarThickness: 36
          },
          {
            label: 'High Risk',
            data: highData,
            backgroundColor: PALETTE.riskHigh,
            borderRadius: 0,
            maxBarThickness: 36
          }
        ]
      },
      options: {
        animation: false,
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: {
              boxWidth: 8,
              boxHeight: 8,
              usePointStyle: true,
              pointStyle: 'circle',
              font: { family: getComputedStyle(document.documentElement).getPropertyValue("--font-sans").trim(), size: window.innerWidth < 440 ? 10 : 12, weight: '500' },
              color: PALETTE.text,
              padding: window.innerWidth < 440 ? 8 : 14
            }
          },
          tooltip: {
            backgroundColor: PALETTE.tooltip,
            padding: 10,
            cornerRadius: 6,
            titleFont: { family: getComputedStyle(document.documentElement).getPropertyValue("--font-sans").trim(), size: 12, weight: '600' },
            bodyFont: { family: getComputedStyle(document.documentElement).getPropertyValue("--font-sans").trim(), size: 11 },
            callbacks: {
              label: (ctx) => {
                if (asPercentage) {
                  return ` ${ctx.dataset.label}: ${ctx.raw}% of division`;
                }
                const divObj = divisions[ctx.dataIndex];
                const pct = divObj && divObj.total ? Math.round((ctx.raw / divObj.total) * 100) : 0;
                return ` ${ctx.dataset.label}: ${ctx.raw} students (${pct}%)`;
              }
            }
          }
        },
        scales: {
          x: {
            stacked: true,
            grid: { display: false },
            ticks: {
              font: { family: getComputedStyle(document.documentElement).getPropertyValue("--font-sans").trim(), size: window.innerWidth < 440 ? 11 : 13, weight: '600' },
              color: PALETTE.ink
            }
          },
          y: {
            stacked: true,
            beginAtZero: true,
            max: asPercentage ? 100 : undefined,
            grid: { color: PALETTE.grid },
            ticks: {
              font: { family: getComputedStyle(document.documentElement).getPropertyValue("--font-mono").trim(), size: window.innerWidth < 440 ? 9 : 11 },
              color: PALETTE.textMuted,
              callback: (val) => asPercentage ? `${val}%` : val,
              precision: 0
            }
          }
        }
      }
    });
  }

  /**
   * 2. Horizontal Bar Chart: Class-wide Top SHAP Contributing Factors
   */
  function renderClassShapChart(canvasId, factors) {
    if (!window.Chart) return;
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    destroyExisting(canvasId);

    const labels = factors.map(f => f.factor);
    const data = factors.map(f => f.importance);
    const colors = factors.map(f => {
      if (f.direction === 'risk_raising') return PALETTE.riskHigh;
      if (f.direction === 'risk_lowering') return PALETTE.riskLow;
      return PALETTE.inkLight;
    });

    chartInstances[canvasId] = new window.Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          data: data,
          backgroundColor: colors,
          borderRadius: 0,
          maxBarThickness: 18
        }]
      },
      options: {
        animation: false,
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: PALETTE.tooltip,
            padding: 10,
            cornerRadius: 6,
            callbacks: {
              label: (ctx) => {
                const f = factors[ctx.dataIndex];
                const dir = f.direction === 'risk_raising' ? 'Increases Risk' : (f.direction === 'risk_lowering' ? 'Protective Factor' : 'Neutral Factor');
                return ` Relative Importance: ${(ctx.raw * 100).toFixed(0)}% (${dir})`;
              }
            }
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: PALETTE.grid },
            ticks: {
              font: { family: getComputedStyle(document.documentElement).getPropertyValue("--font-mono").trim(), size: 11 },
              color: PALETTE.textMuted,
              callback: (val) => `${(val * 100).toFixed(0)}%`
            }
          },
          y: {
            grid: { display: false },
            ticks: {
              font: { family: getComputedStyle(document.documentElement).getPropertyValue("--font-sans").trim(), size: window.innerWidth < 440 ? 10 : 12, weight: '500' },
              color: PALETTE.text,
              callback: function(val) {
                const label = this.getLabelForValue(val);
                if (window.innerWidth < 440 && typeof label === 'string' && label.length > 15) {
                  return label.substring(0, 13) + '...';
                }
                return label;
              }
            }
          }
        }
      }
    });
  }

  /**
   * 3. Trend Line Chart: 6 Months Attendance (%) & Quiz Score
   * Attendance and quiz scores by their returned month labels.
   */
  function renderStudentTrendsChart(canvasId, trends) {
    if (!window.Chart) return;
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    destroyExisting(canvasId);

    chartInstances[canvasId] = new window.Chart(ctx, {
      type: 'line',
      data: {
        labels: trends.months,
        datasets: [
          {
            label: 'Attendance %',
            data: trends.attendance,
            borderColor: PALETTE.ink,
            backgroundColor: 'transparent',
            fill: false,
            borderWidth: 1.75,
            tension: 0,
            pointRadius: 0,
            pointBackgroundColor: PALETTE.ink,
            pointHoverRadius: 3
          },
          {
            label: 'Quiz Avg (out of 100)',
            data: trends.quiz_scores,
            borderColor: PALETTE.chartSecondary,
            backgroundColor: 'transparent',
            borderWidth: 1.75,
            borderDash: [4, 4],
            tension: 0,
            pointRadius: 0,
            pointBackgroundColor: PALETTE.chartSecondary,
            pointHoverRadius: 3
          }
        ]
      },
      options: {
        animation: false,
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            labels: {
              boxWidth: 12,
              usePointStyle: true,
              font: { family: getComputedStyle(document.documentElement).getPropertyValue("--font-sans").trim(), size: 12 },
              color: PALETTE.text
            }
          },
          tooltip: {
            backgroundColor: PALETTE.tooltip,
            cornerRadius: 6
          }
        },
        scales: {
          x: {
            grid: { color: PALETTE.grid },
            ticks: { font: { family: getComputedStyle(document.documentElement).getPropertyValue("--font-sans").trim(), size: 11.5 }, color: PALETTE.text }
          },
          y: {
            min: 0,
            max: 100,
            grid: { color: PALETTE.grid },
            ticks: {
              font: { family: getComputedStyle(document.documentElement).getPropertyValue("--font-mono").trim(), size: 11 },
              color: PALETTE.textMuted,
              callback: (val) => `${val}%`
            }
          }
        }
      }
    });
  }

  /**
   * 4. Bar Chart: Past Semester SGPA
   */
  function renderSgpaChart(canvasId, pastSgpa) {
    if (!window.Chart) return;
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    destroyExisting(canvasId);

    chartInstances[canvasId] = new window.Chart(ctx, {
      type: 'line',
      data: {
        labels: pastSgpa.map(p => p.semester),
        datasets: [{
          label: 'SGPA',
          data: pastSgpa.map(p => p.sgpa),
          borderColor: PALETTE.ink,
          backgroundColor: 'transparent',
          borderWidth: 1.75,
          pointRadius: 0,
          pointHoverRadius: 3,
          tension: 0,
          fill: false
        }]
      },
      options: {
        animation: false,
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: PALETTE.tooltip,
            cornerRadius: 6,
            callbacks: {
              label: (ctx) => ` SGPA: ${ctx.raw} / 10.0`
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { font: { family: getComputedStyle(document.documentElement).getPropertyValue("--font-sans").trim(), size: 12 }, color: PALETTE.text }
          },
          y: {
            min: 0,
            max: 10,
            grid: { color: PALETTE.grid },
            ticks: { font: { family: getComputedStyle(document.documentElement).getPropertyValue("--font-mono").trim(), size: 11 }, color: PALETTE.textMuted }
          }
        }
      }
    });
  }

  /**
   * 5. Subject Comparison Bar Chart
   */
  function renderSubjectBarChart(canvasId, subjects) {
    if (!window.Chart) return;
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    destroyExisting(canvasId);

    chartInstances[canvasId] = new window.Chart(ctx, {
      type: 'bar',
      data: {
        labels: subjects.map(s => s.subject_short),
        datasets: [
          {
            label: 'Attendance %',
            data: subjects.map(s => s.attendance_pct),
            backgroundColor: PALETTE.ink,
            borderRadius: 0,
            maxBarThickness: 24
          },
          {
            label: 'Quiz Avg %',
            data: subjects.map(s => s.quiz_avg),
            backgroundColor: PALETTE.chartSecondary,
            borderRadius: 0,
            maxBarThickness: 24
          }
        ]
      },
      options: {
        animation: false,
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            labels: {
              boxWidth: 12,
              font: { family: getComputedStyle(document.documentElement).getPropertyValue("--font-sans").trim(), size: 12 },
              color: PALETTE.text
            }
          },
          tooltip: {
            backgroundColor: PALETTE.tooltip,
            cornerRadius: 6
          }
        },
        scales: {
          x: {
            min: 0,
            max: 100,
            grid: { color: PALETTE.grid },
            ticks: {
              font: { family: getComputedStyle(document.documentElement).getPropertyValue("--font-mono").trim(), size: 11 },
              color: PALETTE.textMuted,
              callback: (val) => `${val}%`
            }
          },
          y: {
            grid: { display: false },
            ticks: {
              font: { family: getComputedStyle(document.documentElement).getPropertyValue("--font-sans").trim(), size: 12 },
              color: PALETTE.text
            }
          }
        }
      }
    });
  }

  /**
   * 6. SHAP Horizontal Bars for Simulator
   */
  function renderShapChart(canvasId, factors) {
    if (!window.Chart) return;
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    destroyExisting(canvasId);

    const labels = factors.map(f => f.label);
    const data = factors.map(f => f.shap);
    const colors = factors.map(f => f.shap >= 0 ? PALETTE.riskHigh : PALETTE.riskLow);

    chartInstances[canvasId] = new window.Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          data: data,
          backgroundColor: colors,
          borderRadius: 0,
          maxBarThickness: 16
        }]
      },
      options: {
        animation: false,
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: PALETTE.tooltip,
            cornerRadius: 6,
            callbacks: {
              label: (ctx) => ` SHAP Impact: ${ctx.raw >= 0 ? '+' : ''}${ctx.raw}`
            }
          }
        },
        scales: {
          x: {
            grid: { color: PALETTE.grid },
            ticks: {
              font: { family: getComputedStyle(document.documentElement).getPropertyValue("--font-mono").trim(), size: 11 },
              color: PALETTE.textMuted
            }
          },
          y: {
            grid: { display: false },
            ticks: { font: { family: getComputedStyle(document.documentElement).getPropertyValue("--font-sans").trim(), size: 12 }, color: PALETTE.text }
          }
        }
      }
    });
  }

  window.Charts = {
    renderStackedDivisionChart,
    renderClassShapChart,
    renderStudentTrendsChart,
    renderSgpaChart,
    renderSubjectBarChart,
    renderShapChart
  };
})(window);
