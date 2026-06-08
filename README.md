# FinTrack Pro 💰

> A beautiful, offline-first personal finance dashboard — built with pure HTML, CSS & JavaScript. No backend. No database. Just your browser.

[![Deploy to GitHub Pages](https://img.shields.io/badge/Deploy-GitHub%20Pages-6366F1?style=for-the-badge&logo=github)](https://pages.github.com/)
[![PWA Ready](https://img.shields.io/badge/PWA-Ready-10B981?style=for-the-badge)](https://web.dev/progressive-web-apps/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)

---

## ✨ Features

### Core Finance
- ➕ Add income & expense transactions
- 🗂️ Category management (14 expense + 8 income categories)
- 📊 Budget tracker with alerts (80% / 100% warnings)
- 💎 Savings goals with progress tracking
- 📅 Monthly financial reports (PDF print)
- 🔍 Search, filter, edit & delete transactions

### Charts & Analytics
- 📈 Income vs Expenses bar chart (6 months)
- 📉 Savings trend line chart
- 🥧 Expense category donut chart
- 💼 Income source donut chart
- 🔆 Sparkline cards on dashboard
- 📊 Budget vs Actual horizontal bar chart

### Data & Storage
- 💾 LocalStorage (auto-save on every change)
- 🔄 Auto-load on refresh
- 📤 Export transactions to CSV
- 📥 Import transactions from CSV
- 🗄️ Full JSON backup & restore
- 🔁 Currency switcher (INR, USD, EUR, GBP, JPY, AUD, CAD)

### UI/UX
- 🌙 Dark Mode / ☀️ Light Mode toggle
- 🪟 Glassmorphism design system
- 🎞️ Smooth animations & transitions
- 📱 Fully responsive (mobile-first)
- 🎉 Confetti on savings goal completion
- 🔔 Budget alert notifications

### PWA
- 📲 Installable as mobile/desktop app
- ✈️ Full offline support (Service Worker)
- ⚡ Cache-first strategy for fast loads

---

## 🚀 Deploy to GitHub Pages

### Option 1 — GitHub UI (recommended)
1. Click **Fork** or create a new repo and upload these files
2. Go to **Settings → Pages**
3. Set Source: `Deploy from a branch` → `main` → `/ (root)`
4. Click **Save** — your site is live at `https://yourusername.github.io/FinTrackPro/`

### Option 2 — GitHub CLI
```bash
git init
git add .
git commit -m "feat: FinTrack Pro initial release"
git branch -M main
git remote add origin https://github.com/yourusername/FinTrackPro.git
git push -u origin main
# Then enable GitHub Pages in repo Settings
```

---

## 🗂️ Project Structure

```
FinTrackPro/
│
├── index.html            ← Main app (all sections)
├── manifest.json         ← PWA manifest
├── service-worker.js     ← Offline caching
├── README.md
│
├── css/
│   └── style.css         ← Design system + all styles
│
├── js/
│   ├── app.js            ← Main app logic & UI
│   ├── charts.js         ← Chart.js rendering
│   ├── storage.js        ← LocalStorage + CSV/JSON I/O
│   └── reports.js        ← PDF report generation
│
└── assets/
    ├── icons/            ← PWA icons (add your own)
    ├── images/           ← OG image, screenshots
    └── screenshots/      ← App screenshots for PWA
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Markup | HTML5 (semantic) |
| Styles | CSS3 (custom properties, glassmorphism, animations) |
| Logic | Vanilla JavaScript (ES6+, modules pattern) |
| Charts | Chart.js 4.4 (CDN) |
| Fonts | Google Fonts (DM Sans, Syne, JetBrains Mono) |
| Storage | LocalStorage (browser-native) |
| PWA | Service Worker + Web App Manifest |

**Zero dependencies. Zero build step. Zero backend.**

---

## 📦 Adding PWA Icons

Generate icons from any image at [realfavicongenerator.net](https://realfavicongenerator.net/) and place the PNG files in `assets/icons/`:

```
icon-72.png   icon-96.png   icon-128.png  icon-144.png
icon-152.png  icon-192.png  icon-384.png  icon-512.png
```

---

## 📝 CSV Import Format

Your CSV file must have this header row:

```csv
Date,Description,Category,Type,Amount,Note
2024-01-15,Monthly Salary,Salary,income,75000,January pay
2024-01-16,Grocery Shopping,Food & Dining,expense,2450,BigBasket order
```

- **Date**: `YYYY-MM-DD`
- **Type**: `income` or `expense` (lowercase)
- **Amount**: positive number

---

## 🤝 Contributing

PRs welcome! Please open an issue first for major changes.

---

## 📄 License

MIT © FinTrack Pro
