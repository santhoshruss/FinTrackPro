/* ============================================================
   FinTrack Pro — storage.js
   LocalStorage management, import/export, backup/restore
   ============================================================ */
'use strict';

const STORAGE_KEYS = {
  transactions: 'ftp_transactions',
  budgets:      'ftp_budgets',
  savings:      'ftp_savings',
  theme:        'ftp_theme',
  currency:     'ftp_currency',
  userName:     'ftp_userName',
};

const Storage = (() => {

  // ── Read ────────────────────────────────────────────────────
  function load() {
    try {
      return {
        transactions: JSON.parse(localStorage.getItem(STORAGE_KEYS.transactions)) || [],
        budgets:      JSON.parse(localStorage.getItem(STORAGE_KEYS.budgets))      || [],
        savings:      JSON.parse(localStorage.getItem(STORAGE_KEYS.savings))      || [],
        theme:        localStorage.getItem(STORAGE_KEYS.theme)    || 'dark',
        currency:     localStorage.getItem(STORAGE_KEYS.currency) || 'INR',
        userName:     localStorage.getItem(STORAGE_KEYS.userName) || 'User',
      };
    } catch (e) {
      console.error('[Storage] Load error:', e);
      return { transactions: [], budgets: [], savings: [], theme: 'dark', currency: 'INR', userName: 'User' };
    }
  }

  // ── Write ───────────────────────────────────────────────────
  function save(state) {
    try {
      localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(state.transactions));
      localStorage.setItem(STORAGE_KEYS.budgets,      JSON.stringify(state.budgets));
      localStorage.setItem(STORAGE_KEYS.savings,      JSON.stringify(state.savings));
      localStorage.setItem(STORAGE_KEYS.theme,        state.theme);
      localStorage.setItem(STORAGE_KEYS.currency,     state.currency);
      localStorage.setItem(STORAGE_KEYS.userName,     state.userName);
    } catch (e) {
      console.error('[Storage] Save error:', e);
    }
  }

  // ── Clear ───────────────────────────────────────────────────
  function clear() {
    Object.values(STORAGE_KEYS).forEach(k => localStorage.removeItem(k));
  }

  // ── Export to JSON (backup) ─────────────────────────────────
  function exportJSON(state) {
    const data = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      transactions: state.transactions,
      budgets: state.budgets,
      savings: state.savings,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `fintrack-backup-${formatDateFile()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ── Import from JSON (restore) ──────────────────────────────
  function importJSON(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = e => {
        try {
          const data = JSON.parse(e.target.result);
          if (!data.transactions) throw new Error('Invalid backup file');
          resolve({
            transactions: data.transactions || [],
            budgets:      data.budgets      || [],
            savings:      data.savings      || [],
          });
        } catch (err) { reject(err); }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  }

  // ── Export transactions to CSV ──────────────────────────────
  function exportCSV(transactions, currencySymbol) {
    const headers = ['Date', 'Description', 'Category', 'Type', 'Amount', 'Note'];
    const rows = transactions.map(t => [
      t.date,
      `"${(t.description || '').replace(/"/g, '""')}"`,
      t.category,
      t.type,
      t.amount.toFixed(2),
      `"${(t.note || '').replace(/"/g, '""')}"`
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `fintrack-transactions-${formatDateFile()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ── Import from CSV ─────────────────────────────────────────
  function importCSV(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = e => {
        try {
          const lines = e.target.result.trim().split('\n');
          if (lines.length < 2) throw new Error('Empty CSV');
          // Skip header
          const transactions = lines.slice(1).map((line, i) => {
            const cols = parseCSVLine(line);
            if (cols.length < 5) return null;
            const [date, description, category, type, amount, note] = cols;
            if (!['income', 'expense'].includes(type.toLowerCase())) return null;
            const amt = parseFloat(amount);
            if (isNaN(amt) || amt <= 0) return null;
            return {
              id:          `import-${Date.now()}-${i}`,
              date:        date.trim(),
              description: description.trim(),
              category:    category.trim(),
              type:        type.toLowerCase().trim(),
              amount:      amt,
              note:        note ? note.trim() : '',
            };
          }).filter(Boolean);
          resolve(transactions);
        } catch (err) { reject(err); }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  }

  // ── CSV line parser (handles quoted fields) ─────────────────
  function parseCSVLine(line) {
    const result = [];
    let cur = '', inQuote = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuote && line[i+1] === '"') { cur += '"'; i++; }
        else inQuote = !inQuote;
      } else if (ch === ',' && !inQuote) {
        result.push(cur); cur = '';
      } else {
        cur += ch;
      }
    }
    result.push(cur);
    return result;
  }

  // ── Helpers ─────────────────────────────────────────────────
  function formatDateFile() {
    const d = new Date();
    return `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
  }

  return { load, save, clear, exportJSON, importJSON, exportCSV, importCSV };
})();
