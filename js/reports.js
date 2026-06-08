/* ============================================================
   FinTrack Pro — reports.js
   Financial report generation (HTML → print/PDF)
   ============================================================ */
'use strict';

const Reports = (() => {

  // ── Generate & Download Full Financial Report (print dialog → PDF) ──
  function downloadReport(state, month) {
    const transactions = state.transactions.filter(t => t.date.startsWith(month));
    const income   = transactions.filter(t => t.type === 'income').reduce((s,t) => s + t.amount, 0);
    const expenses = transactions.filter(t => t.type === 'expense').reduce((s,t) => s + t.amount, 0);
    const savings  = income - expenses;
    const rate     = income > 0 ? ((savings / income) * 100).toFixed(1) : 0;
    const sym      = App.currencySymbol(state.currency);

    // Category breakdown
    const catMap = {};
    transactions.filter(t => t.type === 'expense').forEach(t => {
      catMap[t.category] = (catMap[t.category] || 0) + t.amount;
    });
    const cats = Object.entries(catMap).sort((a,b) => b[1]-a[1]);

    const [year, mon] = month.split('-');
    const monthLabel  = new Date(+year, +mon-1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    const reportHTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>FinTrack Pro — Report ${monthLabel}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #1a1a2e; background: #fff; padding: 40px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 36px; border-bottom: 3px solid #6366F1; padding-bottom: 20px; }
    .brand { font-size: 24px; font-weight: 800; color: #6366F1; }
    .brand span { color: #06B6D4; }
    .meta { font-size: 12px; color: #888; text-align: right; line-height: 1.6; }
    h2 { font-size: 18px; color: #1a1a2e; margin-bottom: 16px; padding-bottom: 8px; border-bottom: 1px solid #e5e7eb; }
    .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 32px; }
    .sum-card { background: linear-gradient(135deg, #f8f9ff, #f0f2ff); border-radius: 12px; padding: 18px; border: 1px solid #e5e7eb; }
    .sum-label { font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: .05em; margin-bottom: 6px; }
    .sum-value { font-size: 22px; font-weight: 700; }
    .sum-value.green { color: #10B981; }
    .sum-value.red   { color: #EF4444; }
    .sum-value.blue  { color: #6366F1; }
    .sum-value.cyan  { color: #06B6D4; }
    .cats { margin-bottom: 32px; }
    .cat-row { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid #f3f4f6; }
    .cat-name { flex: 1; font-size: 13px; }
    .cat-pct  { font-size: 12px; color: #888; width: 40px; text-align: right; }
    .cat-bar  { width: 120px; height: 6px; background: #f0f2ff; border-radius: 99px; overflow: hidden; }
    .cat-fill { height: 100%; border-radius: 99px; background: linear-gradient(90deg,#6366F1,#06B6D4); }
    .cat-amt  { font-size: 13px; font-weight: 600; width: 90px; text-align: right; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 32px; }
    th { background: #f0f2ff; padding: 10px 12px; text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: .05em; color: #6366F1; }
    td { padding: 9px 12px; border-bottom: 1px solid #f3f4f6; }
    tr:hover td { background: #fafbff; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 99px; font-size: 10px; font-weight: 600; }
    .badge.income  { background: #D1FAE5; color: #059669; }
    .badge.expense { background: #FEE2E2; color: #DC2626; }
    .footer { text-align: center; font-size: 11px; color: #bbb; margin-top: 40px; padding-top: 16px; border-top: 1px solid #e5e7eb; }
    @media print {
      body { padding: 20px; }
      .summary { grid-template-columns: repeat(4,1fr); }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">FinTrack <span>Pro</span></div>
      <div style="font-size:13px;color:#888;margin-top:4px">Personal Finance Dashboard</div>
    </div>
    <div class="meta">
      <strong>${monthLabel} Report</strong><br>
      Generated: ${new Date().toLocaleDateString('en-US', { dateStyle: 'long' })}<br>
      Currency: ${state.currency}
    </div>
  </div>

  <h2>Financial Summary</h2>
  <div class="summary">
    <div class="sum-card"><div class="sum-label">Total Income</div><div class="sum-value green">${sym}${fmt(income)}</div></div>
    <div class="sum-card"><div class="sum-label">Total Expenses</div><div class="sum-value red">${sym}${fmt(expenses)}</div></div>
    <div class="sum-card"><div class="sum-label">Net Savings</div><div class="sum-value blue">${sym}${fmt(savings)}</div></div>
    <div class="sum-card"><div class="sum-label">Savings Rate</div><div class="sum-value cyan">${rate}%</div></div>
  </div>

  ${cats.length ? `
  <h2>Expense Categories</h2>
  <div class="cats">
    ${cats.map(([cat, amt]) => {
      const pct = expenses > 0 ? ((amt/expenses)*100).toFixed(1) : 0;
      return `<div class="cat-row">
        <div class="cat-name">${cat}</div>
        <div class="cat-bar"><div class="cat-fill" style="width:${pct}%"></div></div>
        <div class="cat-pct">${pct}%</div>
        <div class="cat-amt">${sym}${fmt(amt)}</div>
      </div>`;
    }).join('')}
  </div>` : ''}

  <h2>Transaction Details (${transactions.length} transactions)</h2>
  <table>
    <thead>
      <tr><th>Date</th><th>Description</th><th>Category</th><th>Type</th><th style="text-align:right">Amount</th><th>Note</th></tr>
    </thead>
    <tbody>
      ${transactions.sort((a,b) => new Date(b.date) - new Date(a.date)).map(t => `
      <tr>
        <td>${new Date(t.date).toLocaleDateString('en-US',{month:'short',day:'numeric'})}</td>
        <td>${escHtml(t.description)}</td>
        <td>${t.category}</td>
        <td><span class="badge ${t.type}">${t.type}</span></td>
        <td style="text-align:right;color:${t.type==='income'?'#10B981':'#EF4444'};font-weight:600">
          ${t.type==='income'?'+':'-'}${sym}${fmt(t.amount)}
        </td>
        <td style="color:#888">${escHtml(t.note || '—')}</td>
      </tr>`).join('')}
    </tbody>
  </table>

  <div class="footer">
    FinTrack Pro — Generated automatically. This report is for personal use only.
  </div>
  <script>window.onload = () => window.print();<\/script>
</body>
</html>`;

    const win = window.open('', '_blank');
    if (win) {
      win.document.write(reportHTML);
      win.document.close();
    }
  }

  function fmt(n) {
    return Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function escHtml(str) {
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  return { downloadReport };
})();
