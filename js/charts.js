/* ============================================================
   FinTrack Pro — charts.js
   All Chart.js instances and rendering logic
   ============================================================ */
'use strict';

const Charts = (() => {
  const instances = {};

  const PALETTE = [
    '#6366F1','#8B5CF6','#06B6D4','#10B981','#F59E0B',
    '#EF4444','#EC4899','#14B8A6','#F97316','#84CC16','#A78BFA'
  ];

  function destroyChart(id) {
    if (instances[id]) { instances[id].destroy(); delete instances[id]; }
  }

  function getGridColor() {
    return getComputedStyle(document.documentElement).getPropertyValue('--border').trim() || 'rgba(255,255,255,0.07)';
  }

  function getTextColor() {
    return getComputedStyle(document.documentElement).getPropertyValue('--text-2').trim() || '#9A9EC8';
  }

  function baseOptions() {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(15,17,32,0.95)',
          titleColor: '#E8EAFF',
          bodyColor: '#9A9EC8',
          borderColor: 'rgba(99,102,241,0.3)',
          borderWidth: 1,
          padding: 12,
          cornerRadius: 10,
          callbacks: {
            label: ctx => ` ${window.App ? App.fmt(ctx.parsed.y !== undefined ? ctx.parsed.y : ctx.parsed) : ctx.formattedValue}`
          }
        }
      },
      animation: { duration: 600, easing: 'easeInOutQuart' }
    };
  }

  // ── Sparkline (tiny area chart) ──────────────────────────────
  function sparkline(canvasId, data, color) {
    destroyChart(canvasId);
    const el = document.getElementById(canvasId);
    if (!el) return;
    const gradient = el.getContext('2d').createLinearGradient(0, 0, 0, 40);
    gradient.addColorStop(0, color + '60');
    gradient.addColorStop(1, color + '00');
    instances[canvasId] = new Chart(el, {
      type: 'line',
      data: {
        labels: data.map((_, i) => i),
        datasets: [{
          data,
          borderColor: color,
          borderWidth: 2,
          fill: true,
          backgroundColor: gradient,
          tension: 0.4,
          pointRadius: 0,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { enabled: false } },
        scales: { x: { display: false }, y: { display: false } },
        animation: { duration: 600 }
      }
    });
  }

  // ── Bar Chart (Income vs Expenses) ──────────────────────────
  function barChart(canvasId, labels, incomeData, expenseData) {
    destroyChart(canvasId);
    const el = document.getElementById(canvasId);
    if (!el) return;
    const opts = baseOptions();
    opts.scales = {
      x: {
        grid: { color: getGridColor(), drawBorder: false },
        ticks: { color: getTextColor(), font: { size: 11 } }
      },
      y: {
        grid: { color: getGridColor(), drawBorder: false },
        ticks: { color: getTextColor(), font: { size: 11 }, callback: v => App.fmtShort(v) }
      }
    };
    opts.plugins.legend = {
      display: true,
      position: 'top',
      labels: { color: getTextColor(), boxWidth: 12, padding: 16, font: { size: 11 } }
    };
    opts.plugins.tooltip.callbacks.label = ctx =>
      ` ${ctx.dataset.label}: ${App.fmt(ctx.parsed.y)}`;

    instances[canvasId] = new Chart(el, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Income',
            data: incomeData,
            backgroundColor: 'rgba(16,185,129,0.75)',
            borderColor: '#10B981',
            borderWidth: 1.5,
            borderRadius: 6,
            borderSkipped: false,
          },
          {
            label: 'Expenses',
            data: expenseData,
            backgroundColor: 'rgba(239,68,68,0.75)',
            borderColor: '#EF4444',
            borderWidth: 1.5,
            borderRadius: 6,
            borderSkipped: false,
          }
        ]
      },
      options: opts
    });
  }

  // ── Doughnut / Pie Chart ─────────────────────────────────────
  function donutChart(canvasId, labels, data, title) {
    destroyChart(canvasId);
    const el = document.getElementById(canvasId);
    if (!el) return;
    const opts = baseOptions();
    opts.cutout = '65%';
    opts.plugins.legend = {
      display: true, position: 'bottom',
      labels: { color: getTextColor(), boxWidth: 10, padding: 14, font: { size: 11 } }
    };
    opts.plugins.tooltip.callbacks.label = ctx =>
      ` ${ctx.label}: ${App.fmt(ctx.parsed)}`;
    opts.plugins.centerText = { text: title || '' };

    if (data.length === 0) {
      data = [1]; labels = ['No Data']; 
    }

    instances[canvasId] = new Chart(el, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data,
          backgroundColor: PALETTE.slice(0, data.length),
          borderColor: 'transparent',
          borderWidth: 0,
          hoverOffset: 6,
        }]
      },
      options: opts
    });
  }

  // ── Line Chart (Savings Trend) ───────────────────────────────
  function lineChart(canvasId, labels, savingsData) {
    destroyChart(canvasId);
    const el = document.getElementById(canvasId);
    if (!el) return;
    const ctx = el.getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, 300);
    gradient.addColorStop(0, 'rgba(99,102,241,0.35)');
    gradient.addColorStop(1, 'rgba(99,102,241,0.00)');
    const opts = baseOptions();
    opts.scales = {
      x: {
        grid: { color: getGridColor(), drawBorder: false },
        ticks: { color: getTextColor(), font: { size: 11 } }
      },
      y: {
        grid: { color: getGridColor(), drawBorder: false },
        ticks: { color: getTextColor(), font: { size: 11 }, callback: v => App.fmtShort(v) }
      }
    };
    instances[canvasId] = new Chart(el, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Savings',
          data: savingsData,
          borderColor: '#6366F1',
          borderWidth: 2.5,
          fill: true,
          backgroundColor: gradient,
          tension: 0.4,
          pointRadius: 4,
          pointBackgroundColor: '#6366F1',
          pointBorderColor: 'rgba(99,102,241,0.3)',
          pointBorderWidth: 4,
          pointHoverRadius: 6,
        }]
      },
      options: opts
    });
  }

  // ── Horizontal Bar (Budget Progress) ────────────────────────
  function budgetBar(canvasId, labels, spentData, limitData) {
    destroyChart(canvasId);
    const el = document.getElementById(canvasId);
    if (!el) return;
    const opts = baseOptions();
    opts.indexAxis = 'y';
    opts.scales = {
      x: {
        grid: { color: getGridColor(), drawBorder: false },
        ticks: { color: getTextColor(), font: { size: 11 }, callback: v => App.fmtShort(v) },
        stacked: false,
      },
      y: {
        grid: { display: false },
        ticks: { color: getTextColor(), font: { size: 11 } }
      }
    };
    opts.plugins.tooltip.callbacks.label = ctx =>
      ` ${ctx.dataset.label}: ${App.fmt(ctx.parsed.x)}`;

    instances[canvasId] = new Chart(el, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Spent',
            data: spentData,
            backgroundColor: spentData.map((v, i) => v > limitData[i] ? '#EF4444CC' : '#6366F1CC'),
            borderRadius: 4, borderSkipped: false,
          },
          {
            label: 'Limit',
            data: limitData,
            backgroundColor: 'rgba(255,255,255,0.06)',
            borderColor: 'rgba(255,255,255,0.15)',
            borderWidth: 1,
            borderRadius: 4, borderSkipped: false,
          }
        ]
      },
      options: opts
    });
  }

  // ── Refresh all charts (after theme change) ──────────────────
  function refreshAll() {
    Object.values(instances).forEach(c => {
      if (c && c.options && c.options.scales) {
        const gc = getGridColor(), tc = getTextColor();
        Object.values(c.options.scales).forEach(s => {
          if (s.grid) s.grid.color = gc;
          if (s.ticks) s.ticks.color = tc;
          if (s.plugins && s.plugins.legend) s.options.plugins.legend.labels.color = tc;
        });
        c.update();
      }
    });
  }

  return { sparkline, barChart, donutChart, lineChart, budgetBar, refreshAll };
})();
