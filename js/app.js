/* ============================================================
   FinTrack Pro — app.js
   Main application logic, UI, state management
   ============================================================ */
'use strict';

// ── Global State ──────────────────────────────────────────────
const CATEGORIES = {
  income:  ['Salary','Freelance','Investment','Bonus','Rental','Gift','Side Hustle','Other Income'],
  expense: ['Food & Dining','Housing & Rent','Transport','Entertainment','Shopping','Health & Medical',
            'Education','Utilities','Travel','Insurance','Subscriptions','Personal Care','Family','Other']
};

const CAT_ICONS = {
  'Salary':'💼','Freelance':'💻','Investment':'📈','Bonus':'🎁','Rental':'🏘️','Gift':'🎀','Side Hustle':'⚡','Other Income':'💰',
  'Food & Dining':'🍔','Housing & Rent':'🏠','Transport':'🚗','Entertainment':'🎬','Shopping':'🛍️',
  'Health & Medical':'❤️','Education':'📚','Utilities':'💡','Travel':'✈️','Insurance':'🛡️',
  'Subscriptions':'📺','Personal Care':'✨','Family':'👨‍👩‍👧','Other':'📦'
};

const CURRENCIES = {
  INR: { symbol: '₹', name: 'Indian Rupee',  locale: 'en-IN' },
  USD: { symbol: '$', name: 'US Dollar',      locale: 'en-US' },
  EUR: { symbol: '€', name: 'Euro',           locale: 'de-DE' },
  GBP: { symbol: '£', name: 'British Pound',  locale: 'en-GB' },
  JPY: { symbol: '¥', name: 'Japanese Yen',   locale: 'ja-JP' },
  AUD: { symbol: 'A$', name: 'Australian Dollar', locale: 'en-AU' },
  CAD: { symbol: 'C$', name: 'Canadian Dollar',   locale: 'en-CA' },
};

let state = {
  transactions: [],
  budgets:      [],
  savings:      [],
  theme:        'dark',
  currency:     'INR',
  userName:     'User',
  editTxId:     null,
  editBudgetId: null,
  currentSection: 'dashboard',
  txFilters: { search: '', type: 'all', category: 'all', month: '' },
};

// ── Currency helpers ──────────────────────────────────────────
const App = {
  currencySymbol: (code) => CURRENCIES[code]?.symbol || code,
  fmt: (n) => {
    const cur = CURRENCIES[state.currency] || CURRENCIES.INR;
    return cur.symbol + Math.abs(n).toLocaleString(cur.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  },
  fmtShort: (n) => {
    const sym = App.currencySymbol(state.currency);
    const abs = Math.abs(n);
    if (abs >= 1e7) return sym + (abs/1e7).toFixed(1) + 'Cr';
    if (abs >= 1e5) return sym + (abs/1e5).toFixed(1) + 'L';
    if (abs >= 1e3) return sym + (abs/1e3).toFixed(1) + 'K';
    return sym + abs.toFixed(0);
  }
};
window.App = App;

// ── Boot ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const loaded = Storage.load();
  Object.assign(state, loaded);
  applyTheme(state.theme);
  initCurrencySelector();
  initNav();
  initModals();
  initFilters();
  initSearch();
  initParticles();
  initPWA();
  populateCategoryDropdowns();
  renderAll();
  initReportMonth();

  setTimeout(() => {
    document.getElementById('loaderOverlay')?.classList.add('hidden');
    document.getElementById('appShell')?.classList.add('visible');
    revealCards();
  }, 1200);

  // Global search cross-section
  document.getElementById('globalSearch')?.addEventListener('input', e => {
    const q = e.target.value.toLowerCase().trim();
    if (state.currentSection !== 'transactions') {
      if (q.length > 0) switchSection('transactions');
    }
    state.txFilters.search = q;
    document.getElementById('txSearch').value = q;
    renderTransactions();
  });
});

// ── Theme ─────────────────────────────────────────────────────
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  state.theme = theme;
  const lbl = document.getElementById('themeLabel');
  const ico  = document.getElementById('themeIcon');
  if (lbl) lbl.textContent = theme === 'dark' ? 'Light Mode' : 'Dark Mode';
  if (ico) ico.innerHTML = theme === 'dark' ? sunIcon() : moonIcon();
  Storage.save(state);
  Charts.refreshAll();
}

function sunIcon() {
  return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`;
}
function moonIcon() {
  return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
}

// ── Currency ──────────────────────────────────────────────────
function initCurrencySelector() {
  const sel = document.getElementById('currencySelect');
  if (!sel) return;
  Object.entries(CURRENCIES).forEach(([code, info]) => {
    const opt = document.createElement('option');
    opt.value = code;
    opt.textContent = `${info.symbol} ${code}`;
    if (code === state.currency) opt.selected = true;
    sel.appendChild(opt);
  });
  sel.addEventListener('change', () => {
    state.currency = sel.value;
    Storage.save(state);
    renderAll();
  });
}

// ── Navigation ────────────────────────────────────────────────
function initNav() {
  document.querySelectorAll('.nav-item[data-section]').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      switchSection(link.dataset.section);
      closeSidebar();
    });
  });
  document.getElementById('hamburger')?.addEventListener('click', openSidebar);
  document.getElementById('sidebarClose')?.addEventListener('click', closeSidebar);
  document.getElementById('sidebarOverlay')?.addEventListener('click', closeSidebar);
  document.getElementById('themeToggle')?.addEventListener('click', e => {
    e.preventDefault();
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  });
  document.getElementById('clearDataBtn')?.addEventListener('click', e => {
    e.preventDefault();
    confirmAction('Reset all data? This cannot be undone.', () => {
      Storage.clear();
      state.transactions = []; state.budgets = []; state.savings = [];
      renderAll();
      showToast('All data cleared.', 'info');
    });
  });
  document.getElementById('exportCSVBtn')?.addEventListener('click', e => {
    e.preventDefault();
    Storage.exportCSV(state.transactions, state.currency);
    showToast('CSV exported!', 'success');
  });
  document.getElementById('importCSVBtn')?.addEventListener('click', e => {
    e.preventDefault();
    document.getElementById('importCSVFile').click();
  });
  document.getElementById('importCSVFile')?.addEventListener('change', async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const imported = await Storage.importCSV(file);
      state.transactions.push(...imported);
      Storage.save(state);
      renderAll();
      showToast(`Imported ${imported.length} transactions!`, 'success');
    } catch (err) {
      showToast('Failed to import: ' + err.message, 'error');
    }
    e.target.value = '';
  });
  document.getElementById('backupBtn')?.addEventListener('click', e => {
    e.preventDefault();
    Storage.exportJSON(state);
    showToast('Backup downloaded!', 'success');
  });
  document.getElementById('restoreBtn')?.addEventListener('click', e => {
    e.preventDefault();
    document.getElementById('restoreFile').click();
  });
  document.getElementById('restoreFile')?.addEventListener('change', async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = await Storage.importJSON(file);
      confirmAction(`Restore backup? This will replace all current data.`, () => {
        Object.assign(state, data);
        Storage.save(state);
        renderAll();
        showToast('Data restored!', 'success');
      });
    } catch (err) {
      showToast('Failed to restore: ' + err.message, 'error');
    }
    e.target.value = '';
  });

  // User name edit
  document.getElementById('userName')?.addEventListener('click', () => {
    const newName = prompt('Enter your name:', state.userName);
    if (newName && newName.trim()) {
      state.userName = newName.trim().slice(0, 20);
      Storage.save(state);
      document.getElementById('userName').textContent = state.userName;
      document.getElementById('userInitials').textContent = getInitials(state.userName);
    }
  });
  const nameEl = document.getElementById('userName');
  if (nameEl) nameEl.textContent = state.userName;
  const initEl = document.getElementById('userInitials');
  if (initEl) initEl.textContent = getInitials(state.userName);
}

function switchSection(section) {
  state.currentSection = section;
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item[data-section]').forEach(n => n.classList.remove('active'));
  const sec = document.getElementById(`section-${section}`);
  if (sec) { sec.classList.add('active'); revealCards(sec); }
  const nav = document.querySelector(`.nav-item[data-section="${section}"]`);
  if (nav) nav.classList.add('active');
  const titles = { dashboard:'Dashboard', transactions:'Transactions', analytics:'Analytics', budgets:'Budgets', reports:'Reports', savings:'Savings' };
  const el = document.getElementById('pageTitle');
  if (el) el.textContent = titles[section] || section;

  if (section === 'analytics') renderAnalytics();
  if (section === 'reports')   renderReport();
}

window.switchSection = switchSection;

function openSidebar()  { document.getElementById('sidebar')?.classList.add('open'); document.getElementById('sidebarOverlay')?.classList.add('visible'); }
function closeSidebar() { document.getElementById('sidebar')?.classList.remove('open'); document.getElementById('sidebarOverlay')?.classList.remove('visible'); }

// ── Modals ────────────────────────────────────────────────────
function initModals() {
  // Transaction modal
  ['addTransactionBtn','addTxBtn2','fabBtn'].forEach(id => {
    document.getElementById(id)?.addEventListener('click', () => openTxModal());
  });
  document.getElementById('txModalClose')?.addEventListener('click', closeTxModal);
  document.getElementById('txModalCancel')?.addEventListener('click', closeTxModal);
  document.getElementById('txModal')?.addEventListener('click', e => {
    if (e.target.id === 'txModal') closeTxModal();
  });
  document.getElementById('txModalSave')?.addEventListener('click', saveTx);

  // Type toggle
  document.querySelectorAll('.type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      populateTxCategoryOptions(btn.dataset.type);
    });
  });

  // Budget modal
  document.getElementById('addBudgetBtn')?.addEventListener('click', openBudgetModal);
  document.getElementById('budgetModalClose')?.addEventListener('click', closeBudgetModal);
  document.getElementById('budgetModalCancel')?.addEventListener('click', closeBudgetModal);
  document.getElementById('budgetModal')?.addEventListener('click', e => {
    if (e.target.id === 'budgetModal') closeBudgetModal();
  });
  document.getElementById('budgetModalSave')?.addEventListener('click', saveBudget);

  // Savings modal
  document.getElementById('addSavingsBtn')?.addEventListener('click', openSavingsModal);
  document.getElementById('savingsModalClose')?.addEventListener('click', closeSavingsModal);
  document.getElementById('savingsModalCancel')?.addEventListener('click', closeSavingsModal);
  document.getElementById('savingsModal')?.addEventListener('click', e => {
    if (e.target.id === 'savingsModal') closeSavingsModal();
  });
  document.getElementById('savingsModalSave')?.addEventListener('click', saveSavingsGoal);

  // Download report
  document.getElementById('downloadReportBtn')?.addEventListener('click', () => {
    const month = document.getElementById('reportMonth')?.value;
    if (month) Reports.downloadReport(state, month);
  });

  // Keyboard
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeTxModal(); closeBudgetModal(); closeSavingsModal(); }
  });
}

function openTxModal(id = null) {
  state.editTxId = id;
  const modal = document.getElementById('txModal');
  const title = document.getElementById('txModalTitle');
  title.textContent = id ? 'Edit Transaction' : 'Add Transaction';
  // Reset form
  document.getElementById('txDescription').value = '';
  document.getElementById('txAmount').value = '';
  document.getElementById('txNote').value = '';
  document.getElementById('txDate').value = new Date().toISOString().slice(0,10);
  // Default type = income
  document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
  document.querySelector('.type-btn[data-type="income"]').classList.add('active');
  populateTxCategoryOptions('income');

  if (id) {
    const tx = state.transactions.find(t => t.id === id);
    if (!tx) return;
    document.getElementById('txDescription').value = tx.description;
    document.getElementById('txAmount').value = tx.amount;
    document.getElementById('txNote').value = tx.note || '';
    document.getElementById('txDate').value = tx.date;
    document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
    document.querySelector(`.type-btn[data-type="${tx.type}"]`).classList.add('active');
    populateTxCategoryOptions(tx.type);
    document.getElementById('txCategory').value = tx.category;
  }

  modal.classList.add('active');
  setTimeout(() => document.getElementById('txDescription')?.focus(), 50);
}

function closeTxModal() {
  document.getElementById('txModal')?.classList.remove('active');
  state.editTxId = null;
}

function saveTx() {
  const description = document.getElementById('txDescription').value.trim();
  const amount      = parseFloat(document.getElementById('txAmount').value);
  const date        = document.getElementById('txDate').value;
  const category    = document.getElementById('txCategory').value;
  const note        = document.getElementById('txNote').value.trim();
  const type        = document.querySelector('.type-btn.active')?.dataset.type || 'income';

  if (!description) return shakeFocus('txDescription');
  if (!amount || amount <= 0) return shakeFocus('txAmount');
  if (!date) return shakeFocus('txDate');

  if (state.editTxId) {
    const idx = state.transactions.findIndex(t => t.id === state.editTxId);
    if (idx >= 0) {
      state.transactions[idx] = { ...state.transactions[idx], description, amount, date, category, note, type };
      showToast('Transaction updated!', 'success');
    }
  } else {
    state.transactions.push({ id: genId(), description, amount, date, category, note, type, createdAt: Date.now() });
    showToast('Transaction added!', 'success');
    if (type === 'expense') checkBudgetAlert(category, amount);
  }
  Storage.save(state);
  renderAll();
  closeTxModal();
}

function deleteTx(id) {
  confirmAction('Delete this transaction?', () => {
    state.transactions = state.transactions.filter(t => t.id !== id);
    Storage.save(state);
    renderAll();
    showToast('Transaction deleted.', 'info');
  });
}
window.deleteTx = deleteTx;

function editTx(id) { openTxModal(id); }
window.editTx = editTx;

// ── Budget Modal ──────────────────────────────────────────────
function openBudgetModal(id = null) {
  state.editBudgetId = id;
  document.getElementById('budgetModalTitle').textContent = id ? 'Edit Budget' : 'Create Budget';
  document.getElementById('budgetName').value = '';
  document.getElementById('budgetLimit').value = '';
  document.getElementById('budgetPeriod').value = 'monthly';
  populateBudgetCategoryOptions();

  if (id) {
    const b = state.budgets.find(b => b.id === id);
    if (!b) return;
    document.getElementById('budgetName').value = b.name;
    document.getElementById('budgetLimit').value = b.limit;
    document.getElementById('budgetPeriod').value = b.period;
    document.getElementById('budgetCategory').value = b.category;
  }
  document.getElementById('budgetModal').classList.add('active');
}

function closeBudgetModal() { document.getElementById('budgetModal')?.classList.remove('active'); }

function saveBudget() {
  const name     = document.getElementById('budgetName').value.trim();
  const limit    = parseFloat(document.getElementById('budgetLimit').value);
  const period   = document.getElementById('budgetPeriod').value;
  const category = document.getElementById('budgetCategory').value;

  if (!name) return shakeFocus('budgetName');
  if (!limit || limit <= 0) return shakeFocus('budgetLimit');

  if (state.editBudgetId) {
    const idx = state.budgets.findIndex(b => b.id === state.editBudgetId);
    if (idx >= 0) state.budgets[idx] = { ...state.budgets[idx], name, limit, period, category };
    showToast('Budget updated!', 'success');
  } else {
    state.budgets.push({ id: genId(), name, limit, period, category, createdAt: Date.now() });
    showToast('Budget created!', 'success');
  }
  Storage.save(state);
  renderBudgets();
  closeBudgetModal();
}

function deleteBudget(id) {
  confirmAction('Delete this budget?', () => {
    state.budgets = state.budgets.filter(b => b.id !== id);
    Storage.save(state);
    renderBudgets();
    showToast('Budget deleted.', 'info');
  });
}
window.deleteBudget = deleteBudget;
window.editBudget = id => openBudgetModal(id);

// ── Savings Modal ─────────────────────────────────────────────
function openSavingsModal(id = null) {
  document.getElementById('savingsGoalName').value = '';
  document.getElementById('savingsGoalTarget').value = '';
  document.getElementById('savingsGoalCurrent').value = '';
  document.getElementById('savingsGoalDeadline').value = '';
  document.getElementById('savingsModal').classList.add('active');
  document.getElementById('savingsModalTitle').textContent = id ? 'Edit Goal' : 'New Savings Goal';
  state._editSavingsId = id;
  if (id) {
    const s = state.savings.find(s => s.id === id);
    if (s) {
      document.getElementById('savingsGoalName').value = s.name;
      document.getElementById('savingsGoalTarget').value = s.target;
      document.getElementById('savingsGoalCurrent').value = s.current;
      document.getElementById('savingsGoalDeadline').value = s.deadline || '';
    }
  }
}

function closeSavingsModal() { document.getElementById('savingsModal')?.classList.remove('active'); }

function saveSavingsGoal() {
  const name     = document.getElementById('savingsGoalName').value.trim();
  const target   = parseFloat(document.getElementById('savingsGoalTarget').value);
  const current  = parseFloat(document.getElementById('savingsGoalCurrent').value) || 0;
  const deadline = document.getElementById('savingsGoalDeadline').value;

  if (!name) return shakeFocus('savingsGoalName');
  if (!target || target <= 0) return shakeFocus('savingsGoalTarget');

  if (state._editSavingsId) {
    const idx = state.savings.findIndex(s => s.id === state._editSavingsId);
    if (idx >= 0) state.savings[idx] = { ...state.savings[idx], name, target, current, deadline };
    showToast('Goal updated!', 'success');
  } else {
    state.savings.push({ id: genId(), name, target, current, deadline, createdAt: Date.now() });
    showToast('Savings goal created!', 'success');
  }
  state._editSavingsId = null;
  Storage.save(state);
  renderSavings();
  closeSavingsModal();
}

function deleteSavingsGoal(id) {
  confirmAction('Delete this savings goal?', () => {
    state.savings = state.savings.filter(s => s.id !== id);
    Storage.save(state);
    renderSavings();
    showToast('Goal deleted.', 'info');
  });
}
window.deleteSavingsGoal = deleteSavingsGoal;
window.editSavingsGoal = id => openSavingsModal(id);

function addToSavings(id) {
  const s = state.savings.find(s => s.id === id);
  if (!s) return;
  const amt = parseFloat(prompt(`Add amount to "${s.name}" (Current: ${App.fmt(s.current)}):`) || 0);
  if (amt > 0) {
    s.current = Math.min(s.current + amt, s.target);
    Storage.save(state);
    renderSavings();
    if (s.current >= s.target) {
      showToast(`🎉 Goal "${s.name}" reached!`, 'success');
      launchConfetti();
    } else {
      showToast(`Added ${App.fmt(amt)} to "${s.name}"!`, 'success');
    }
  }
}
window.addToSavings = addToSavings;

// ── Filters ───────────────────────────────────────────────────
function initFilters() {
  document.getElementById('txSearch')?.addEventListener('input', e => {
    state.txFilters.search = e.target.value.toLowerCase().trim();
    renderTransactions();
  });
  document.getElementById('txTypeFilter')?.addEventListener('change', e => {
    state.txFilters.type = e.target.value;
    renderTransactions();
  });
  document.getElementById('txCatFilter')?.addEventListener('change', e => {
    state.txFilters.category = e.target.value;
    renderTransactions();
  });
  document.getElementById('txMonthFilter')?.addEventListener('change', e => {
    state.txFilters.month = e.target.value;
    renderTransactions();
  });
  document.getElementById('txClearFilters')?.addEventListener('click', () => {
    state.txFilters = { search: '', type: 'all', category: 'all', month: '' };
    document.getElementById('txSearch').value = '';
    document.getElementById('txTypeFilter').value = 'all';
    document.getElementById('txCatFilter').value = 'all';
    document.getElementById('txMonthFilter').value = '';
    renderTransactions();
  });
  document.getElementById('reportMonth')?.addEventListener('change', renderReport);
}

function initSearch() {
  // already handled in initNav globalSearch
}

// ── Populate dropdowns ────────────────────────────────────────
function populateCategoryDropdowns() {
  populateTxCategoryOptions('income');
  populateBudgetCategoryOptions();
  populateTxCatFilter();
}

function populateTxCategoryOptions(type) {
  const sel = document.getElementById('txCategory');
  if (!sel) return;
  sel.innerHTML = '';
  (CATEGORIES[type] || CATEGORIES.income).forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat; opt.textContent = `${CAT_ICONS[cat] || '📌'} ${cat}`;
    sel.appendChild(opt);
  });
}

function populateBudgetCategoryOptions() {
  const sel = document.getElementById('budgetCategory');
  if (!sel) return;
  sel.innerHTML = '';
  CATEGORIES.expense.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat; opt.textContent = `${CAT_ICONS[cat] || '📌'} ${cat}`;
    sel.appendChild(opt);
  });
}

function populateTxCatFilter() {
  const sel = document.getElementById('txCatFilter');
  if (!sel) return;
  sel.innerHTML = '<option value="all">All Categories</option>';
  [...CATEGORIES.income, ...CATEGORIES.expense].forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat; opt.textContent = cat;
    sel.appendChild(opt);
  });
}

// ── Render All ────────────────────────────────────────────────
function renderAll() {
  renderDashboard();
  renderTransactions();
  renderBudgets();
  renderSavings();
  if (state.currentSection === 'analytics') renderAnalytics();
  if (state.currentSection === 'reports')   renderReport();
  updateNotificationBadge();
}

// ── Dashboard ─────────────────────────────────────────────────
function renderDashboard() {
  const now = new Date();
  const ym  = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
  const prevYm = getPrevMonth(ym);

  const thisMonth = state.transactions.filter(t => t.date.startsWith(ym));
  const prevMonth = state.transactions.filter(t => t.date.startsWith(prevYm));

  const income   = thisMonth.filter(t => t.type === 'income').reduce((s,t)=>s+t.amount,0);
  const expenses = thisMonth.filter(t => t.type === 'expense').reduce((s,t)=>s+t.amount,0);
  const savings  = income - expenses;
  const balance  = state.transactions.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0)
                 - state.transactions.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);

  const pIncome   = prevMonth.filter(t => t.type === 'income').reduce((s,t)=>s+t.amount,0);
  const pExpenses = prevMonth.filter(t => t.type === 'expense').reduce((s,t)=>s+t.amount,0);

  animateValue('totalBalance',   balance);
  animateValue('monthlyIncome',  income);
  animateValue('monthlyExpenses',expenses);
  animateValue('monthlySavings', savings);

  setText('currentMonthLabel', formatMonth(ym));
  setChangePct('incomeChange',   income,   pIncome,   '↑','↓');
  setChangePct('expenseChange',  expenses, pExpenses, '↑','↓');
  const rate = income > 0 ? ((savings/income)*100).toFixed(1) : 0;
  setText('savingsRate', `${rate}% savings rate`);

  // Sparklines - last 6 months data
  const months = last6Months();
  const sparkInc = months.map(m => state.transactions.filter(t=>t.date.startsWith(m)&&t.type==='income').reduce((s,t)=>s+t.amount,0));
  const sparkExp = months.map(m => state.transactions.filter(t=>t.date.startsWith(m)&&t.type==='expense').reduce((s,t)=>s+t.amount,0));
  const sparkSav = months.map((m,i) => sparkInc[i] - sparkExp[i]);
  const sparkBal = sparkInc.map((_,i) => sparkInc.slice(0,i+1).reduce((a,b)=>a+b,0) - sparkExp.slice(0,i+1).reduce((a,b)=>a+b,0));
  Charts.sparkline('sparkBalance', sparkBal, '#6366F1');
  Charts.sparkline('sparkIncome',  sparkInc, '#10B981');
  Charts.sparkline('sparkExpense', sparkExp, '#EF4444');
  Charts.sparkline('sparkSavings', sparkSav, '#06B6D4');

  // Mini bar chart
  const labels = months.map(m => { const [y,mo]=m.split('-'); return new Date(+y,+mo-1,1).toLocaleDateString('en-US',{month:'short'}); });
  Charts.barChart('barChart', labels, sparkInc, sparkExp);

  // Mini donut
  const catMap = {};
  thisMonth.filter(t=>t.type==='expense').forEach(t => { catMap[t.category] = (catMap[t.category]||0)+t.amount; });
  const catEntries = Object.entries(catMap).sort((a,b)=>b[1]-a[1]);
  Charts.donutChart('pieChart', catEntries.map(c=>c[0]), catEntries.map(c=>c[1]));

  // Recent transactions
  renderRecentTx();
}

function renderRecentTx() {
  const list  = document.getElementById('recentTxList');
  if (!list) return;
  const recent = [...state.transactions].sort((a,b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
  if (!recent.length) {
    list.innerHTML = `<div class="empty-state"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".3"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg><p>No transactions yet. Add one to get started!</p></div>`;
    return;
  }
  list.innerHTML = recent.map(t => txRowHTML(t)).join('');
}

// ── Transactions ──────────────────────────────────────────────
function renderTransactions() {
  const f = state.txFilters;
  let txs = [...state.transactions].sort((a,b) => new Date(b.date) - new Date(a.date));
  if (f.search)   txs = txs.filter(t => (t.description+t.category+t.note).toLowerCase().includes(f.search));
  if (f.type !== 'all') txs = txs.filter(t => t.type === f.type);
  if (f.category !== 'all') txs = txs.filter(t => t.category === f.category);
  if (f.month)    txs = txs.filter(t => t.date.startsWith(f.month));

  const tbody = document.getElementById('txTableBody');
  const empty = document.getElementById('txEmptyState');
  const count = document.getElementById('txCount');

  if (count) count.textContent = txs.length + ' transaction' + (txs.length !== 1 ? 's' : '');

  if (!txs.length) {
    if (tbody) tbody.innerHTML = '';
    if (empty) empty.style.display = 'flex';
    return;
  }
  if (empty) empty.style.display = 'none';
  if (tbody) tbody.innerHTML = txs.map(t => `
    <tr class="tx-row fade-in">
      <td>
        <div class="tx-desc-cell">
          <div class="tx-icon">${CAT_ICONS[t.category] || '📌'}</div>
          <div>
            <div class="tx-desc">${escHtml(t.description)}</div>
            ${t.note ? `<div class="tx-note-tiny">${escHtml(t.note)}</div>` : ''}
          </div>
        </div>
      </td>
      <td><span class="cat-chip">${t.category}</span></td>
      <td class="tx-date-cell">${formatDateShort(t.date)}</td>
      <td><span class="badge badge-${t.type}">${t.type}</span></td>
      <td class="tx-amt ${t.type}">${t.type==='income'?'+':'-'}${App.fmt(t.amount)}</td>
      <td class="tx-actions">
        <button class="icon-btn-sm" onclick="editTx('${t.id}')" title="Edit">✏️</button>
        <button class="icon-btn-sm danger" onclick="deleteTx('${t.id}')" title="Delete">🗑️</button>
      </td>
    </tr>`).join('');
}

function txRowHTML(t) {
  return `<div class="tx-item">
    <div class="tx-item-left">
      <div class="tx-icon">${CAT_ICONS[t.category] || '📌'}</div>
      <div>
        <div class="tx-desc">${escHtml(t.description)}</div>
        <div class="tx-meta">${t.category} · ${formatDateShort(t.date)}</div>
      </div>
    </div>
    <div class="tx-amount ${t.type}">${t.type==='income'?'+':'-'}${App.fmt(t.amount)}</div>
  </div>`;
}

// ── Budgets ───────────────────────────────────────────────────
function renderBudgets() {
  const grid = document.getElementById('budgetsGrid');
  if (!grid) return;
  if (!state.budgets.length) {
    grid.innerHTML = `<div class="empty-state glass-card"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".3"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg><p>No budgets yet. Create your first budget goal!</p></div>`;
    return;
  }
  const now = new Date();
  const ym  = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;

  grid.innerHTML = state.budgets.map(b => {
    const spent = state.transactions
      .filter(t => t.type === 'expense' && t.category === b.category && (b.period === 'monthly' ? t.date.startsWith(ym) : true))
      .reduce((s,t) => s+t.amount, 0);
    const pct  = Math.min((spent / b.limit) * 100, 100).toFixed(1);
    const over = spent > b.limit;
    const color = over ? '#EF4444' : pct > 75 ? '#F59E0B' : '#10B981';
    return `<div class="budget-card glass-card reveal">
      <div class="budget-header">
        <div>
          <div class="budget-name">${escHtml(b.name)}</div>
          <div class="budget-cat">${CAT_ICONS[b.category]||'📌'} ${b.category} · ${b.period}</div>
        </div>
        <div class="budget-actions">
          <button class="icon-btn-sm" onclick="editBudget('${b.id}')">✏️</button>
          <button class="icon-btn-sm danger" onclick="deleteBudget('${b.id}')">🗑️</button>
        </div>
      </div>
      <div class="budget-amounts">
        <span class="budget-spent" style="color:${color}">${App.fmt(spent)} spent</span>
        <span class="budget-limit">of ${App.fmt(b.limit)}</span>
      </div>
      <div class="budget-bar-wrap">
        <div class="budget-bar-track">
          <div class="budget-bar-fill" style="width:${pct}%;background:${color}"></div>
        </div>
        <div class="budget-pct" style="color:${color}">${pct}%</div>
      </div>
      ${over ? `<div class="budget-alert">⚠️ Over budget by ${App.fmt(spent - b.limit)}</div>` : ''}
    </div>`;
  }).join('');

  // Budget chart
  if (state.budgets.length > 0) {
    const now = new Date();
    const ym  = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
    const labels = state.budgets.map(b => b.name);
    const spentData = state.budgets.map(b =>
      state.transactions.filter(t => t.type==='expense' && t.category===b.category && t.date.startsWith(ym)).reduce((s,t)=>s+t.amount,0)
    );
    const limitData = state.budgets.map(b => b.limit);
    Charts.budgetBar('budgetChart', labels, spentData, limitData);
  }
}

// ── Savings ───────────────────────────────────────────────────
function renderSavings() {
  const grid = document.getElementById('savingsGrid');
  if (!grid) return;
  if (!state.savings.length) {
    grid.innerHTML = `<div class="empty-state glass-card"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".3"><path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20z"/><path d="M12 8v4l3 3"/></svg><p>No savings goals yet. Start saving today!</p></div>`;
    return;
  }
  grid.innerHTML = state.savings.map(s => {
    const pct = Math.min((s.current / s.target) * 100, 100).toFixed(1);
    const done = s.current >= s.target;
    const daysLeft = s.deadline ? Math.ceil((new Date(s.deadline) - new Date()) / 86400000) : null;
    return `<div class="savings-card glass-card reveal">
      <div class="savings-header">
        <div>
          <div class="savings-name">${escHtml(s.name)}${done ? ' 🎉' : ''}</div>
          ${s.deadline ? `<div class="savings-deadline">${daysLeft > 0 ? daysLeft + ' days left' : 'Deadline passed'} · ${formatDateShort(s.deadline)}</div>` : ''}
        </div>
        <div class="budget-actions">
          <button class="icon-btn-sm" onclick="editSavingsGoal('${s.id}')">✏️</button>
          <button class="icon-btn-sm danger" onclick="deleteSavingsGoal('${s.id}')">🗑️</button>
        </div>
      </div>
      <div class="savings-amounts">
        <span class="savings-current">${App.fmt(s.current)}</span>
        <span class="savings-target">/ ${App.fmt(s.target)}</span>
      </div>
      <div class="budget-bar-wrap">
        <div class="budget-bar-track">
          <div class="budget-bar-fill" style="width:${pct}%;background:${done?'#10B981':'#6366F1'}"></div>
        </div>
        <div class="budget-pct">${pct}%</div>
      </div>
      <button class="btn btn-ghost btn-sm" style="margin-top:.75rem;width:100%" onclick="addToSavings('${s.id}')">+ Add Funds</button>
    </div>`;
  }).join('');
}

// ── Analytics ─────────────────────────────────────────────────
function renderAnalytics() {
  const months = last6Months();
  const labels = months.map(m => { const [y,mo]=m.split('-'); return new Date(+y,+mo-1,1).toLocaleDateString('en-US',{month:'short'}); });
  const incData = months.map(m => state.transactions.filter(t=>t.date.startsWith(m)&&t.type==='income').reduce((s,t)=>s+t.amount,0));
  const expData = months.map(m => state.transactions.filter(t=>t.date.startsWith(m)&&t.type==='expense').reduce((s,t)=>s+t.amount,0));
  const savData = incData.map((inc,i) => inc - expData[i]);

  Charts.barChart('barChart2', labels, incData, expData);
  Charts.lineChart('lineChart', labels, savData);

  const allExp = state.transactions.filter(t=>t.type==='expense');
  const catMap = {};
  allExp.forEach(t => { catMap[t.category]=(catMap[t.category]||0)+t.amount; });
  const catEntries = Object.entries(catMap).sort((a,b)=>b[1]-a[1]).slice(0,8);
  Charts.donutChart('pieChart2', catEntries.map(c=>c[0]), catEntries.map(c=>c[1]));

  const allInc = state.transactions.filter(t=>t.type==='income');
  const incCatMap = {};
  allInc.forEach(t => { incCatMap[t.category]=(incCatMap[t.category]||0)+t.amount; });
  const incCatEntries = Object.entries(incCatMap).sort((a,b)=>b[1]-a[1]).slice(0,8);
  Charts.donutChart('incomeChart', incCatEntries.map(c=>c[0]), incCatEntries.map(c=>c[1]));
}

// ── Reports ───────────────────────────────────────────────────
function initReportMonth() {
  const sel = document.getElementById('reportMonth');
  if (!sel) return;
  sel.innerHTML = '';
  const months = last12Months();
  months.reverse().forEach(m => {
    const opt = document.createElement('option');
    opt.value = m;
    opt.textContent = formatMonth(m);
    sel.appendChild(opt);
  });
  sel.value = months[months.length - 1];
}

function renderReport() {
  const month = document.getElementById('reportMonth')?.value;
  if (!month) return;
  const txs      = state.transactions.filter(t => t.date.startsWith(month));
  const income   = txs.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
  const expenses = txs.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);
  const savings  = income - expenses;
  const rate     = income > 0 ? ((savings/income)*100).toFixed(1) : 0;

  setText('rptIncome',   App.fmt(income));
  setText('rptExpenses', App.fmt(expenses));
  setText('rptSavings',  App.fmt(savings));
  setText('rptRate',     rate + '%');

  const catMap = {};
  txs.filter(t=>t.type==='expense').forEach(t => { catMap[t.category]=(catMap[t.category]||0)+t.amount; });
  const cats = Object.entries(catMap).sort((a,b)=>b[1]-a[1]);

  const rptCats = document.getElementById('rptCategories');
  if (rptCats) {
    if (!cats.length) { rptCats.innerHTML = '<p style="color:var(--text-2);padding:1rem 0">No expense data for this period.</p>'; return; }
    rptCats.innerHTML = cats.map(([cat, amt]) => {
      const pct = expenses > 0 ? ((amt/expenses)*100).toFixed(1) : 0;
      return `<div class="report-cat-row">
        <div class="report-cat-icon">${CAT_ICONS[cat]||'📌'}</div>
        <div class="report-cat-info">
          <div class="report-cat-name">${cat}</div>
          <div class="report-cat-bar"><div style="width:${pct}%;height:100%;background:linear-gradient(90deg,#6366F1,#06B6D4);border-radius:99px"></div></div>
        </div>
        <div class="report-cat-pct">${pct}%</div>
        <div class="report-cat-amt">${App.fmt(amt)}</div>
      </div>`;
    }).join('');
  }
}

// ── Budget alert ──────────────────────────────────────────────
function checkBudgetAlert(category, amount) {
  const now = new Date();
  const ym  = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
  const budget = state.budgets.find(b => b.category === category && b.period === 'monthly');
  if (!budget) return;
  const spent = state.transactions
    .filter(t => t.type==='expense' && t.category===category && t.date.startsWith(ym))
    .reduce((s,t) => s+t.amount, 0);
  const pct = (spent / budget.limit) * 100;
  if (pct >= 100) showToast(`⚠️ Over budget on "${category}"! Limit: ${App.fmt(budget.limit)}`, 'error');
  else if (pct >= 80) showToast(`⚠️ 80%+ of "${category}" budget used!`, 'warning');
}

function updateNotificationBadge() {
  const now = new Date();
  const ym  = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
  let alerts = 0;
  state.budgets.forEach(b => {
    const spent = state.transactions.filter(t=>t.type==='expense'&&t.category===b.category&&t.date.startsWith(ym)).reduce((s,t)=>s+t.amount,0);
    if (spent > b.limit) alerts++;
  });
  const dot = document.getElementById('notifDot');
  if (dot) dot.style.display = alerts > 0 ? 'block' : 'none';
}

// ── PWA Install ───────────────────────────────────────────────
function initPWA() {
  let deferredPrompt;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e;
    const btn = document.getElementById('installPWABtn');
    if (btn) { btn.style.display = 'flex'; btn.onclick = () => { deferredPrompt.prompt(); btn.style.display = 'none'; }; }
  });
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./service-worker.js')
      .then(reg => console.log('[PWA] SW registered'))
      .catch(err => console.log('[PWA] SW failed:', err));
  }
}

// ── Particles ─────────────────────────────────────────────────
function initParticles() {
  const canvas = document.getElementById('particleCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let particles = [];
  function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
  resize();
  window.addEventListener('resize', resize);
  for (let i = 0; i < 45; i++) particles.push({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: Math.random() * 1.5 + 0.5,
    dx: (Math.random() - 0.5) * 0.3,
    dy: (Math.random() - 0.5) * 0.3,
    o: Math.random() * 0.5 + 0.1,
  });
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(99,102,241,${p.o})`;
      ctx.fill();
      p.x += p.dx; p.y += p.dy;
      if (p.x < 0 || p.x > canvas.width)  p.dx *= -1;
      if (p.y < 0 || p.y > canvas.height) p.dy *= -1;
    });
    requestAnimationFrame(draw);
  }
  draw();
}

// ── Confetti ──────────────────────────────────────────────────
function launchConfetti() {
  const canvas = document.getElementById('confettiCanvas');
  if (!canvas) return;
  canvas.style.display = 'block';
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth; canvas.height = window.innerHeight;
  const pieces = Array.from({length: 120}, () => ({
    x: Math.random()*canvas.width, y: -20,
    r: Math.random()*6+3, c: `hsl(${Math.random()*360},80%,60%)`,
    dx: (Math.random()-0.5)*4, dy: Math.random()*4+2,
    rot: Math.random()*360, drot: (Math.random()-0.5)*6,
  }));
  let frame = 0;
  function step() {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    pieces.forEach(p => {
      ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.rot*Math.PI/180);
      ctx.fillStyle = p.c; ctx.fillRect(-p.r/2,-p.r/2,p.r,p.r);
      ctx.restore();
      p.x+=p.dx; p.y+=p.dy; p.rot+=p.drot;
    });
    frame++;
    if (frame < 120) requestAnimationFrame(step);
    else { canvas.style.display='none'; ctx.clearRect(0,0,canvas.width,canvas.height); }
  }
  step();
}

// ── Toast Notifications ───────────────────────────────────────
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  const icons = { success:'✅', error:'❌', warning:'⚠️', info:'ℹ️' };
  toast.innerHTML = `<span>${icons[type]||''}</span> ${escHtml(message)}`;
  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('visible'));
  setTimeout(() => {
    toast.classList.remove('visible');
    setTimeout(() => toast.remove(), 400);
  }, 3500);
}

// ── Reveal animations ─────────────────────────────────────────
function revealCards(parent = document) {
  const els = parent.querySelectorAll('.reveal');
  els.forEach((el, i) => {
    const delay = parseInt(el.dataset.delay || 0) + i * 40;
    setTimeout(() => el.classList.add('revealed'), delay);
  });
}

// ── Confirm dialog ────────────────────────────────────────────
function confirmAction(msg, onConfirm) {
  const modal = document.getElementById('confirmModal');
  const msgEl = document.getElementById('confirmMessage');
  const okBtn = document.getElementById('confirmOk');
  const cancelBtn = document.getElementById('confirmCancel');
  if (!modal) { if (confirm(msg)) onConfirm(); return; }
  msgEl.textContent = msg;
  modal.classList.add('active');
  const cleanup = () => { modal.classList.remove('active'); okBtn.onclick = null; cancelBtn.onclick = null; };
  okBtn.onclick = () => { onConfirm(); cleanup(); };
  cancelBtn.onclick = cleanup;
}

// ── Animated value counter ────────────────────────────────────
function animateValue(id, target) {
  const el = document.getElementById(id);
  if (!el) return;
  const start = parseFloat(el.dataset.raw || 0) || 0;
  el.dataset.raw = target;
  const duration = 700, startTime = performance.now();
  function step(now) {
    const p = Math.min((now - startTime) / duration, 1);
    const ease = 1 - Math.pow(1-p, 3);
    el.textContent = App.fmt(start + (target - start) * ease);
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// ── Shake animation for invalid fields ───────────────────────
function shakeFocus(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.focus();
  el.classList.add('shake');
  setTimeout(() => el.classList.remove('shake'), 500);
}

// ── Misc helpers ──────────────────────────────────────────────
function genId() { return Date.now().toString(36) + Math.random().toString(36).slice(2,8); }
function getInitials(name) { return name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2); }
function escHtml(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function setText(id, text) { const el = document.getElementById(id); if (el) el.textContent = text; }

function formatMonth(ym) {
  const [y,m] = ym.split('-');
  return new Date(+y,+m-1,1).toLocaleDateString('en-US',{month:'long',year:'numeric'});
}
function formatDateShort(dateStr) {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
}
function getPrevMonth(ym) {
  const [y,m] = ym.split('-').map(Number);
  const d = new Date(y, m-2, 1);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
}
function last6Months() {
  const now = new Date(), months = [];
  for (let i=5;i>=0;i--) {
    const d = new Date(now.getFullYear(), now.getMonth()-i, 1);
    months.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`);
  }
  return months;
}
function last12Months() {
  const now = new Date(), months = [];
  for (let i=11;i>=0;i--) {
    const d = new Date(now.getFullYear(), now.getMonth()-i, 1);
    months.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`);
  }
  return months;
}
function setChangePct(id, current, prev, upChar, downChar) {
  const el = document.getElementById(id);
  if (!el) return;
  if (!prev) { el.textContent = 'No data last month'; el.className = 'stat-change'; return; }
  const pct = (((current - prev) / prev) * 100).toFixed(1);
  const up  = current >= prev;
  el.textContent  = `${up ? upChar : downChar} ${Math.abs(pct)}% vs last month`;
  el.className    = `stat-change ${up ? 'positive' : 'negative'}`;
}
