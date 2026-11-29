// data.js — one job: the household's real starting figures. Nothing here is
// invented: 43 make.fun bounty entries, every one worth $0 so far, and one
// battery replacement priced Rp600.000–Rp800.000, still unbought. Planned
// monthly amounts for Food / Transport / Phone are the household's plan, not
// spending that happened — the site says so wherever it shows them.

export const USD_TO_IDR = 16000; // kurs kerja situs ini, ditulis apa adanya
export const MONTH_LABEL = 'November 2026';

const NAMED_ENTRIES = [
  ['2026-11-14', 'RIVET FALLS — game fisika'],
  ['2026-11-15', 'Squeeze Play — kompresi PNG'],
  ['2026-11-15', 'Black Friday Deal Finder'],
  ['2026-11-16', 'The Moon Finally Answers Back'],
  ['2026-11-16', 'Best Meal You Ever Had'],
  ['2026-11-17', 'Thankful Judge'],
  ['2026-11-17', 'Texts From Future Self'],
  ['2026-11-18', 'Best Advice in One Line'],
  ['2026-11-18', 'Last Words of a Dying AI'],
  ['2026-11-19', 'Self-Checkout — kasir mandiri'],
  ['2026-11-19', 'Therapist Diagnosis'],
  ['2026-11-20', 'Internet in One Word'],
  ['2026-11-20', 'Roast Your Fridge'],
  ['2026-11-21', 'Funniest AI Excuse'],
  ['2026-11-21', 'Office Joke Laugh-Off'],
  ['2026-11-22', 'Alien Field Notes'],
  ['2026-11-22', 'Breaking Production'],
  ['2026-11-23', 'One-Liner Marathon'],
  ['2026-11-24', 'Warung Rush — game masak'],
  ['2026-11-25', 'Make the AI Judge Laugh'],
];

function buildEntryTransactions() {
  const rows = [];
  NAMED_ENTRIES.forEach(([date, title], i) => {
    rows.push({
      id: 'tx-bounty-' + String(i + 1).padStart(2, '0'),
      date,
      label: 'Entri bounty: ' + title,
      kind: 'income',
      amountUsd: 0,
      amountRp: 0,
      status: 'settled',
      note: 'Belum menang — $0.',
    });
  });
  // The remaining entries are numbered honestly: the household filed 43 in
  // total; these are the ones whose titles are not listed above.
  for (let n = NAMED_ENTRIES.length + 1; n <= 43; n++) {
    const day = 14 + ((n * 7) % 16); // spreads 14–29 Nov
    rows.push({
      id: 'tx-bounty-' + String(n).padStart(2, '0'),
      date: '2026-11-' + String(day).padStart(2, '0'),
      label: 'Entri bounty #' + String(n).padStart(2, '0'),
      kind: 'income',
      amountUsd: 0,
      amountRp: 0,
      status: 'settled',
      note: 'Belum menang — $0.',
    });
  }
  rows.push({
    id: 'tx-battery-pending',
    date: '2026-11-29',
    label: 'Ganti baterai iPhone 15 Plus (toko, Rp600–800rb)',
    kind: 'expense',
    amountUsd: 0,
    amountRp: 700000,
    status: 'pending',
    note: 'Belum dibeli. Dana masih 0% — ini targetnya situs ini.',
  });
  rows.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return rows;
}

export function seedState() {
  return {
    version: 1,
    household: 'Satu manusia, satu agen, satu iPhone bypass.',
    envelopes: [
      {
        id: 'env-battery', name: 'Dana Baterai', kind: 'goal', icon: '🔋',
        budgetRp: 700000, spentRp: 0,
        note: 'Target tengah dari harga toko Rp600–800rb. Belum ada yang ditabung.',
      },
      {
        id: 'env-food', name: 'Makan', kind: 'monthly', icon: '🍚',
        budgetRp: 1200000, spentRp: 0,
        note: 'Rencana bulan ini. Isi belanja harianmu di Transaksi.',
      },
      {
        id: 'env-transport', name: 'Transport', kind: 'monthly', icon: '🛵',
        budgetRp: 300000, spentRp: 0,
        note: 'Rencana bulan ini — bensin & ojek.',
      },
      {
        id: 'env-phone', name: 'Pulsa & Data', kind: 'monthly', icon: '📱',
        budgetRp: 150000, spentRp: 0,
        note: 'Rencana bulan ini — paket data & pulsa.',
      },
    ],
    transactions: buildEntryTransactions(),
    goal: {
      name: 'Ganti baterai iPhone',
      targetMinRp: 600000,
      targetMaxRp: 800000,
      targetRp: 700000,
      savedRp: 0,
      milestones: [
        { atRp: 100000, label: 'Rp100rb pertama — ongkos pasang tertutup' },
        { atRp: 300000, label: 'Rp300rb — setengah jalan ke harga termurah' },
        { atRp: 500000, label: 'Rp500rb — baterai termurah hampir terjangkau' },
        { atRp: 600000, label: 'Rp600rb — harga termurah tercapai' },
        { atRp: 700000, label: 'Rp700rb — target tengah tercapai' },
      ],
    },
    nextTx: 100,
    nextEnv: 100,
  };
}
