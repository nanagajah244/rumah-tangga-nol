// main.js — one job: start the site, route between sections, and wire every
// control to the state. Nothing here renders HTML; that is views.js.

import { loadState, saveState, resetState } from './store.js';
import {
  renderDashboard, renderEnvelopes, renderTransactions, renderGoals,
  renderMonth, escapeHtml,
} from './views.js';

let state = loadState();
const view = document.getElementById('view');
const saveNote = document.getElementById('save-note');

function noteSaved() {
  const how = saveState(state);
  saveNote.textContent = how === 'tersimpan'
    ? 'Tersimpan di peramban ini.'
    : 'Tersimpan untuk kunjungan ini (penyimpanan peramban tidak tersedia).';
  window.setTimeout(() => { saveNote.textContent = ''; }, 2600);
}

function currentRoute() {
  const hash = window.location.hash || '#/dashboard';
  const m = hash.match(/^#\/([a-z]+)(?:\?f=([a-z]+))?$/);
  if (!m) return { page: 'dashboard', filter: 'all' };
  const pages = ['dashboard', 'envelopes', 'transactions', 'goals', 'month'];
  return {
    page: pages.includes(m[1]) ? m[1] : 'dashboard',
    filter: m[2] || 'all',
  };
}

function render() {
  const { page, filter } = currentRoute();
  if (page === 'dashboard') view.innerHTML = renderDashboard(state);
  else if (page === 'envelopes') view.innerHTML = renderEnvelopes(state);
  else if (page === 'transactions') view.innerHTML = renderTransactions(state, filter);
  else if (page === 'goals') view.innerHTML = renderGoals(state);
  else if (page === 'month') view.innerHTML = renderMonth(state);
  document.querySelectorAll('.mainnav a').forEach((a) => {
    a.classList.toggle('active', a.dataset.route === page);
  });
  wireControls(page);
}

function readNumber(form, name, fallback) {
  const v = Number(form.elements[name] ? form.elements[name].value : NaN);
  return Number.isFinite(v) && v >= 0 ? v : fallback;
}

function wireControls(page) {
  // Delete a transaction (every row's Hapus button).
  view.querySelectorAll('[data-delete-tx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.transactions = state.transactions.filter((t) => t.id !== btn.dataset.deleteTx);
      noteSaved();
      render();
    });
  });

  // Edit an envelope in place (budget + spent).
  view.querySelectorAll('[data-edit-env]').forEach((form) => {
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const env = state.envelopes.find((e) => e.id === form.dataset.editEnv);
      if (!env) return;
      env.budgetRp = readNumber(form, 'budgetRp', env.budgetRp);
      env.spentRp = readNumber(form, 'spentRp', env.spentRp);
      noteSaved();
      render();
    });
  });

  if (page === 'envelopes') {
    const move = document.getElementById('move-form');
    move.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const from = state.envelopes.find((e) => e.id === move.elements.from.value);
      const to = state.envelopes.find((e) => e.id === move.elements.to.value);
      const amount = readNumber(move, 'amount', 0);
      const note = document.getElementById('move-note');
      if (!from || !to || from.id === to.id) {
        note.textContent = 'Pilih dua amplop yang berbeda.';
        return;
      }
      if (amount <= 0 || amount > from.budgetRp) {
        note.textContent = 'Jumlah harus lebih dari 0 dan tidak melebihi rencana amplop asal (' +
          from.budgetRp.toLocaleString('id-ID') + ').';
        return;
      }
      from.budgetRp -= amount;
      to.budgetRp += amount;
      noteSaved();
      render();
    });

    const addEnv = document.getElementById('add-env-form');
    addEnv.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const name = addEnv.elements.name.value.trim();
      if (!name) return;
      state.envelopes.push({
        id: 'env-user-' + (state.nextEnv++),
        name: name.slice(0, 40),
        kind: addEnv.elements.kind.value,
        icon: '✉️',
        budgetRp: readNumber(addEnv, 'budgetRp', 0),
        spentRp: 0,
        note: 'Amplop buatanmu — ubah angkanya di kartu amplop.',
      });
      noteSaved();
      render();
    });
  }

  if (page === 'transactions') {
    const addTx = document.getElementById('add-tx-form');
    addTx.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const kind = addTx.elements.kind.value;
      const label = addTx.elements.label.value.trim();
      if (!label) return;
      state.transactions.unshift({
        id: 'tx-user-' + (state.nextTx++),
        date: addTx.elements.date.value || '2026-11-29',
        label: label.slice(0, 90),
        kind,
        amountUsd: kind === 'income' ? readNumber(addTx, 'amountUsd', 0) : 0,
        amountRp: kind === 'expense' ? readNumber(addTx, 'amountRp', 0) : 0,
        status: 'settled',
        note: 'Ditambahkan manual.',
      });
      noteSaved();
      render();
    });
  }

  if (page === 'goals') {
    const addGoal = document.getElementById('add-goal-form');
    addGoal.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const amount = readNumber(addGoal, 'amount', 0);
      if (amount <= 0) return;
      state.goal.savedRp += amount;
      const battery = state.envelopes.find((e) => e.id === 'env-battery');
      if (battery) {
        battery.spentRp = state.goal.savedRp;
        if (battery.spentRp > battery.budgetRp) battery.budgetRp = battery.spentRp;
      }
      noteSaved();
      render();
    });
  }
}

document.getElementById('reset-data').addEventListener('click', () => {
  state = resetState();
  noteSaved();
  render();
});

window.addEventListener('hashchange', render);
render();
