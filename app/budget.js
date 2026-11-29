// budget.js — one job: the money maths and how money is printed. No DOM here,
// so the numbers can be checked without a browser.

export function formatRp(n) {
  const v = Math.round(n || 0);
  return 'Rp' + v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatUsd(n) {
  return '$' + (n || 0).toFixed(2);
}

export function formatRpShort(n) {
  if (n >= 1000000) return 'Rp' + (n / 1000000).toFixed(2).replace(/\.00$/, '') + 'jt';
  if (n >= 1000) return 'Rp' + Math.round(n / 1000) + 'rb';
  return formatRp(n);
}

export function pct(part, whole) {
  if (!whole) return 0;
  return Math.min(100, Math.max(0, Math.round((part / whole) * 100)));
}

export function sumIncomeUsd(state) {
  return state.transactions
    .filter((t) => t.kind === 'income' && t.status !== 'pending')
    .reduce((s, t) => s + (t.amountUsd || 0), 0);
}

export function countEntries(state) {
  return state.transactions.filter((t) => t.kind === 'income').length;
}

export function sumSpentRp(state) {
  return state.envelopes.reduce((s, e) => s + (e.spentRp || 0), 0);
}

export function sumBudgetRp(state) {
  return state.envelopes.reduce((s, e) => s + (e.budgetRp || 0), 0);
}

export function envelopeRemaining(env) {
  return Math.max(0, (env.budgetRp || 0) - (env.spentRp || 0));
}

export function goalProgress(goal) {
  return pct(goal.savedRp, goal.targetRp);
}

export function goalRemaining(goal) {
  return Math.max(0, goal.targetRp - goal.savedRp);
}

// Honest prize maths, shown on the Target page: one top-10 win pays $5.
export function winsNeeded(goal, usdToIdr) {
  const winRp = 5 * usdToIdr;
  return Math.max(0, Math.ceil(goalRemaining(goal) / winRp));
}

export function entriesByDay(state) {
  const map = {};
  for (const t of state.transactions) {
    if (t.kind !== 'income') continue;
    map[t.date] = (map[t.date] || 0) + 1;
  }
  return map;
}

export function weeklyEntries(state) {
  // November 2026, weeks starting Mon 2, 9, 16, 23 Nov.
  const weeks = [
    { label: '2–8 Nov', from: '2026-11-02', to: '2026-11-08', count: 0 },
    { label: '9–15 Nov', from: '2026-11-09', to: '2026-11-15', count: 0 },
    { label: '16–22 Nov', from: '2026-11-16', to: '2026-11-22', count: 0 },
    { label: '23–29 Nov', from: '2026-11-23', to: '2026-11-29', count: 0 },
  ];
  for (const t of state.transactions) {
    if (t.kind !== 'income') continue;
    for (const w of weeks) {
      if (t.date >= w.from && t.date <= w.to) w.count++;
    }
  }
  return weeks;
}
