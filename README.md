# PULSE® — Your money. Your momentum.

A premium, fully interactive personal-finance web app (demo). Built with Next.js 15 (App Router), React 19, TypeScript, Tailwind v4, Motion, GSAP and Recharts.

**🔗 Live demo: https://money-dashboard-teal-seven.vercel.app**

> **All data is fictional.** No bank, card network or payment provider is connected; transfers and cards are simulated in your browser.

## Highlights
- **Ask PULSE** — a local, bilingual assistant that answers from your ledger ("How much did I spend on food?", "Can I afford 5,000?")
- **Time Machine** — drag or replay 18 months; net worth, income, spending and top categories rewind with it
- **Money Flow** — animated income → categories / savings diagram, switchable by month
- **Future You** — what-if sliders (saving, growth, years) projecting net worth against your current plan
- Net-worth hero with animated chart, range selector (1W–ALL) and previous-period comparison
- **Pulse Activity** — 30 days of money flow drawn as a heartbeat
- Transactions workspace: combined search/filters/sort, details drawer, add/delete, CSV export
- Accounts, 3D virtual cards (flip, freeze, limits, create new), 5-step simulated transfer wizard
- Budgets, savings goals (with completion burst), recurring payments, notifications
- Analytics (6 linked charts + financial-health score) and Reports (CSV + print-to-PDF)
- English / Arabic (full RTL), dark / light themes, compact density, privacy blur
- Command center `Ctrl/⌘ + K`; shortcuts: `N` new transaction · `T` transfer · `A` ask PULSE · `?` all shortcuts · `/` search · `G` then `D T A C F B O N R S` to navigate
- One source of truth: every page recalculates from the same local dataset; "Reset demo data" in Settings

## Run
```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
npm run lint && npm run typecheck
```

## Structure
`src/lib` (types, seed, finance maths, i18n) · `src/store` (reducer, context, actions) · `src/components` (ui, shell, charts) · `src/features/*` (one folder per route) · `src/app/*` (routes)

---

Built by [Eslam Raafat](https://new-portfolio-ashy-xi.vercel.app), freelance frontend developer in Egypt.
