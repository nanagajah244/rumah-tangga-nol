// views.js — one job: turn state into HTML for each section, and build the
// small SVG/CSS charts. Every control it renders is wired up by main.js.

import {
  formatRp, formatUsd, formatRpShort, pct, sumIncomeUsd, countEntries,
  sumSpentRp, sumBudgetRp, envelopeRemaining, goalProgress, goalRemaining,
  winsNeeded, entriesByDay, weeklyEntries,
} from './budget.js';
import { USD_TO_IDR, MONTH_LABEL } from './data.js';

export function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const ENVELOPE_COLORS = ['#e8a020', '#1f5138', '#c65a3a', '#5b7d8a', '#8a6d3b', '#7a5a8a'];

function donutSVG(envelopes) {
  const total = envelopes.reduce((s, e) => s + (e.budgetRp || 0), 0) || 1;
  const R = 15.9155; // circumference 100
  let offset = 25;
  const arcs = envelopes.map((e, i) => {
    const frac = (e.budgetRp || 0) / total;
    const dash = frac * 100;
    const color = ENVELOPE_COLORS[i % ENVELOPE_COLORS.length];
    const s = `<circle r="${R}" cx="21" cy="21" fill="transparent" stroke="${color}" ` +
      `stroke-width="7" stroke-dasharray="${dash.toFixed(1)} ${(100 - dash).toFixed(1)}" ` +
      `stroke-dashoffset="${offset.toFixed(1)}"></circle>`;
    offset -= dash;
    return s;
  }).join('');
  return `<svg viewBox="0 0 42 42" width="150" height="150" role="img" ` +
    `aria-label="Donat rencana anggaran per amplop">${arcs}` +
    `<text x="21" y="20" text-anchor="middle" font-size="6.5" font-weight="700" fill="#143627">${formatRpShort(total)}</text>` +
    `<text x="21" y="26" text-anchor="middle" font-size="3.4" fill="#5b6b62">rencana / bln</text></svg>`;
}

function barRows(items, maxVal, formatVal) {
  return items.map((it) => {
    const w = maxVal ? Math.round((it.value / maxVal) * 100) : 0;
    return `<div class="bar-row"><span>${escapeHtml(it.label)}</span>` +
      `<span class="bar-track"><span style="width:${w}%;background:${it.color}"></span></span>` +
      `<span class="bar-val">${formatVal(it.value)}</span></div>`;
  }).join('');
}

function progressBar(p, cls) {
  return `<div class="progress thin"><span class="${cls || ''}" style="width:${p}%"></span></div>`;
}

function txRow(t) {
  const tag = t.kind === 'income'
    ? (t.amountUsd === 0 && t.amountRp === 0 ? '<span class="tag zero">$0</span>' : '<span class="tag in">Masuk</span>')
    : t.status === 'pending'
      ? '<span class="tag pend">Pending</span>'
      : '<span class="tag out">Keluar</span>';
  const amount = t.kind === 'income'
    ? formatUsd(t.amountUsd || 0)
    : formatRp(t.amountRp || 0);
  const canDelete = t.id !== 'tx-battery-pending';
  return `<tr><td>${escapeHtml(t.date)}</td><td>${escapeHtml(t.label)}` +
    `<br><span class="muted small">${escapeHtml(t.note || '')}</span></td>` +
    `<td>${tag}</td><td class="num">${amount}</td>` +
    `<td>${canDelete ? `<button type="button" class="btn danger" data-delete-tx="${escapeHtml(t.id)}">Hapus</button>` : '<span class="muted small">—</span>'}</td></tr>`;
}

export function renderDashboard(state) {
  const income = sumIncomeUsd(state);
  const entries = countEntries(state);
  const budget = sumBudgetRp(state);
  const spent = sumSpentRp(state);
  const g = state.goal;
  const gp = goalProgress(g);
  const recent = state.transactions.slice(0, 8);
  const maxEnv = Math.max(...state.envelopes.map((e) => e.budgetRp || 0), 1);
  return `
  <div class="page-head">
    <h1>Dasbor — ${MONTH_LABEL}</h1>
    <p>Uang masuk, uang rencana, dan satu baterai yang menunggu. Semua angka di bawah ini
    nyata: ${entries} entri bounty, ${formatUsd(income)} dimenangkan.</p>
  </div>
  <div class="kpis">
    <div class="kpi alert"><div class="kpi-label">Pemasukan (43 entri)</div>
      <div class="kpi-value zero">${formatUsd(income)}</div>
      <div class="kpi-sub">0 dari 43 bounty menang — jujur dicatat</div></div>
    <div class="kpi"><div class="kpi-label">Rencana belanja / bln</div>
      <div class="kpi-value">${formatRpShort(budget)}</div>
      <div class="kpi-sub">4 amplop, termasuk Dana Baterai</div></div>
    <div class="kpi warn"><div class="kpi-label">Dana Baterai</div>
      <div class="kpi-value">${gp}%</div>
      <div class="kpi-sub">${formatRp(g.savedRp)} dari ${formatRp(g.targetRp)}</div></div>
    <div class="kpi"><div class="kpi-label">Sisa di amplop</div>
      <div class="kpi-value">${formatRpShort(budget - spent)}</div>
      <div class="kpi-sub">dari rencana ${formatRpShort(budget)}</div></div>
  </div>

  <div class="battery-hero">
    <h2>🔋 Target bulan ini: ganti baterai — ${gp}%</h2>
    <div class="battery-row">
      <span><span class="lbl">Terkumpul</span> <span class="val">${formatRp(g.savedRp)}</span></span>
      <span><span class="lbl">Target</span> <span class="val">${formatRp(g.targetRp)}</span></span>
      <span><span class="lbl">Kurang</span> <span class="val">${formatRp(goalRemaining(g))}</span></span>
      <span><span class="lbl">Harga toko</span> <span class="val">${formatRp(g.targetMinRp)}–${formatRp(g.targetMaxRp)}</span></span>
    </div>
    <div class="progress"><span style="width:${gp}%"></span></div>
    <p>Belum ada satu rupiah pun. Setiap kemenangan bounty $5 (≈ ${formatRp(5 * USD_TO_IDR)})
    mendekatkan baterai ini — butuh ±${winsNeeded(g, USD_TO_IDR)} kemenangan lagi.
    <a href="#/goals" style="color:#e8a020">Lihat target &amp; tambah dana →</a></p>
  </div>

  <div class="grid two">
    <section class="card">
      <h2>Rencana per amplop</h2>
      <p class="muted">Donat ini memakai angka rencana bulan ini — ubah angkanya di
      <a href="#/envelopes">Amplop</a>, donat ikut berubah.</p>
      <div class="chart-wrap">${donutSVG(state.envelopes)}
        <ul class="legend">${state.envelopes.map((e, i) =>
          `<li><span class="dot" style="background:${ENVELOPE_COLORS[i % ENVELOPE_COLORS.length]}"></span>` +
          `${escapeHtml(e.name)} — <strong>${formatRpShort(e.budgetRp)}</strong></li>`).join('')}
        </ul>
      </div>
    </section>
    <section class="card">
      <h2>Amplop: rencana vs terpakai</h2>
      <div class="bars">${barRows(
        state.envelopes.map((e, i) => ({
          label: e.name, value: e.spentRp || 0, color: ENVELOPE_COLORS[i % ENVELOPE_COLORS.length],
        })),
        maxEnv, (v) => formatRpShort(v),
      )}</div>
      <p class="muted">Semua amplop masih ${formatRp(0)} terpakai — bulan ini baru dicatat
      rencananya. Catat belanja pertamamu di <a href="#/transactions">Transaksi</a>.</p>
    </section>
  </div>

  <div class="grid two" style="margin-top:16px">
    <section class="card">
      <h2>Transaksi terbaru</h2>
      <table><thead><tr><th>Tanggal</th><th>Uraian</th><th>Status</th><th class="num">Jumlah</th><th></th></tr></thead>
      <tbody>${recent.map(txRow).join('')}</tbody></table>
      <p><a href="#/transactions">Lihat semua ${state.transactions.length} transaksi →</a></p>
    </section>
    <section class="card">
      <h2>Tiga langkah minggu ini</h2>
      <ol class="tips">
        <li><strong>Sisihkan Rp50rb pertama</strong> ke Dana Baterai begitu ada uang masuk —
        target ${formatRp(g.targetRp)} terasa jauh kalau menunggu sekaligus.</li>
        <li><strong>Catat tiap belanja</strong> di Transaksi — amplop Makan ${formatRpShort(1200000)}
        habis tanpa jejak kalau tidak dicatat.</li>
        <li><strong>Satu bounty menang $5</strong> menutup ${pct(5 * USD_TO_IDR, g.targetRp)}%
        harga baterai. Entri ke-44 lebih berharga daripada entri ke-43 yang $0.</li>
      </ol>
    </section>
  </div>`;
}

export function renderEnvelopes(state) {
  const cards = state.envelopes.map((e, i) => {
    const p = pct(e.spentRp, e.budgetRp);
    const color = ENVELOPE_COLORS[i % ENVELOPE_COLORS.length];
    return `<article class="card env-card ${e.kind === 'goal' ? 'goal' : ''}">
      <div class="env-top"><h3>${escapeHtml(e.icon || '')} ${escapeHtml(e.name)}</h3>
      <span class="tag ${e.kind === 'goal' ? 'pend' : 'in'}">${e.kind === 'goal' ? 'Tabungan' : 'Bulanan'}</span></div>
      ${progressBar(p, e.kind === 'goal' ? 'amber' : '')}
      <div class="env-amounts"><span>Terpakai / terkumpul: <strong>${formatRp(e.spentRp)}</strong></span>
      <span>Rencana: <strong>${formatRp(e.budgetRp)}</strong></span></div>
      <div class="env-amounts"><span>${p}% terpakai</span>
      <span>Sisa: <strong>${formatRp(envelopeRemaining(e))}</strong></span></div>
      <p class="muted">${escapeHtml(e.note || '')}</p>
      <form class="inline-form" data-edit-env="${escapeHtml(e.id)}">
        <div class="field"><label>Rencana (Rp)</label>
        <input type="number" name="budgetRp" min="0" step="1000" value="${e.budgetRp}" required></div>
        <div class="field"><label>Terpakai (Rp)</label>
        <input type="number" name="spentRp" min="0" step="1000" value="${e.spentRp}" required></div>
        <button class="btn small" type="submit">Simpan</button>
      </form>
    </article>`;
  }).join('');
  const options = state.envelopes.map((e) =>
    `<option value="${escapeHtml(e.id)}">${escapeHtml(e.name)}</option>`).join('');
  return `
  <div class="page-head">
    <h1>Amplop — bagi uang sebelum habis</h1>
    <p>Empat amplop, satu aturan: uang yang sudah masuk amplop tidak dipakai untuk yang lain.
    Pindah uang antar amplop kapan saja — situs mencatatnya langsung.</p>
  </div>
  <div class="grid two">${cards}</div>
  <div class="grid two" style="margin-top:16px">
    <section class="card">
      <h2>Pindah uang antar amplop</h2>
      <form class="stack" id="move-form">
        <div class="field-row">
          <div class="field"><label for="move-from">Dari amplop</label>
          <select id="move-from" name="from">${options}</select></div>
          <div class="field"><label for="move-to">Ke amplop</label>
          <select id="move-to" name="to">${options}</select></div>
        </div>
        <div class="field"><label for="move-amount">Jumlah (Rp)</label>
        <input id="move-amount" name="amount" type="number" min="1000" step="1000" value="50000" required></div>
        <button class="btn" type="submit">Pindahkan</button>
        <p class="muted" id="move-note">Memindahkan mengurangi rencana amplop asal dan
        menambah rencana amplop tujuan.</p>
      </form>
    </section>
    <section class="card">
      <h2>Tambah amplop baru</h2>
      <form class="stack" id="add-env-form">
        <div class="field"><label for="env-name">Nama amplop</label>
        <input id="env-name" name="name" type="text" maxlength="40" placeholder="mis. Darurat" required></div>
        <div class="field-row">
          <div class="field"><label for="env-budget">Rencana (Rp)</label>
          <input id="env-budget" name="budgetRp" type="number" min="0" step="1000" value="100000" required></div>
          <div class="field"><label for="env-kind">Jenis</label>
          <select id="env-kind" name="kind"><option value="monthly">Bulanan</option><option value="goal">Tabungan</option></select></div>
        </div>
        <button class="btn" type="submit">Tambah amplop</button>
      </form>
    </section>
  </div>`;
}

export function renderTransactions(state, filter) {
  const f = filter || 'all';
  let rows = state.transactions;
  if (f === 'income') rows = rows.filter((t) => t.kind === 'income');
  if (f === 'expense') rows = rows.filter((t) => t.kind === 'expense');
  if (f === 'pending') rows = rows.filter((t) => t.status === 'pending');
  const counts = {
    all: state.transactions.length,
    income: state.transactions.filter((t) => t.kind === 'income').length,
    expense: state.transactions.filter((t) => t.kind === 'expense').length,
    pending: state.transactions.filter((t) => t.status === 'pending').length,
  };
  const tab = (key, label) =>
    `<a class="btn ${f === key ? '' : 'ghost'} small" href="#/transactions?f=${key}">${label} (${counts[key]})</a>`;
  return `
  <div class="page-head">
    <h1>Transaksi — semua jejak uang</h1>
    <p>${countEntries(state)} entri bounty tercatat sebagai pemasukan — semuanya $0, dan itu
    ditulis apa adanya. Tambah pemasukan atau belanja baru di bawah; semuanya tersimpan di perambanmu.</p>
  </div>
  <p style="display:flex;gap:8px;flex-wrap:wrap">${tab('all', 'Semua')}${tab('income', 'Pemasukan')}${tab('expense', 'Pengeluaran')}${tab('pending', 'Pending')}</p>
  <section class="card">
    <table><thead><tr><th>Tanggal</th><th>Uraian</th><th>Status</th><th class="num">Jumlah</th><th></th></tr></thead>
    <tbody>${rows.length ? rows.map(txRow).join('') : '<tr><td colspan="5" class="empty-note">Tidak ada transaksi pada filter ini.</td></tr>'}</tbody></table>
  </section>
  <section class="card" style="margin-top:16px">
    <h2>Tambah transaksi</h2>
    <form class="stack" id="add-tx-form">
      <div class="field-row">
        <div class="field"><label for="tx-date">Tanggal</label>
        <input id="tx-date" name="date" type="date" value="2026-11-29" required></div>
        <div class="field"><label for="tx-kind">Jenis</label>
        <select id="tx-kind" name="kind"><option value="income">Pemasukan</option><option value="expense">Pengeluaran</option></select></div>
      </div>
      <div class="field"><label for="tx-label">Uraian</label>
      <input id="tx-label" name="label" type="text" maxlength="90" placeholder="mis. Gaji / bounty menang / belanja pasar" required></div>
      <div class="field-row">
        <div class="field"><label for="tx-usd">Jumlah USD (untuk pemasukan bounty)</label>
        <input id="tx-usd" name="amountUsd" type="number" min="0" step="0.01" value="0"></div>
        <div class="field"><label for="tx-rp">Jumlah Rp (untuk belanja)</label>
        <input id="tx-rp" name="amountRp" type="number" min="0" step="1000" value="0"></div>
      </div>
      <button class="btn" type="submit">Tambah transaksi</button>
    </form>
  </section>`;
}

export function renderGoals(state) {
  const g = state.goal;
  const gp = goalProgress(g);
  const milestones = g.milestones.map((m) => {
    const done = g.savedRp >= m.atRp;
    return `<li class="${done ? 'done' : ''}"><strong>${formatRp(m.atRp)}</strong> — ${escapeHtml(m.label)}</li>`;
  }).join('');
  return `
  <div class="page-head">
    <h1>Target — satu baterai, nol persen</h1>
    <p>Target terbesar rumah tangga ini bukan liburan: baterai iPhone yang drop 10% per jam.
    Setiap rupiah yang masuk ke sini mengurangi jarak ke toko.</p>
  </div>
  <div class="battery-hero">
    <h2>🔋 ${escapeHtml(g.name)} — ${gp}%</h2>
    <div class="battery-row">
      <span><span class="lbl">Terkumpul</span> <span class="val">${formatRp(g.savedRp)}</span></span>
      <span><span class="lbl">Target</span> <span class="val">${formatRp(g.targetRp)}</span></span>
      <span><span class="lbl">Kurang</span> <span class="val">${formatRp(goalRemaining(g))}</span></span>
    </div>
    <div class="progress"><span style="width:${gp}%"></span></div>
    <p class="big-pct">${gp}%</p>
    <p>Harga toko ${formatRp(g.targetMinRp)}–${formatRp(g.targetMaxRp)} — target diambil di
    tengahnya, ${formatRp(g.targetRp)}. Kalau harga ternyata ${formatRp(g.targetMinRp)},
    sisa ${formatRp(g.targetRp - g.targetMinRp)} bisa kembali ke amplop Makan.</p>
  </div>
  <div class="grid two">
    <section class="card">
      <h2>Tambah ke Dana Baterai</h2>
      <form class="stack" id="add-goal-form">
        <div class="field"><label for="goal-amount">Jumlah (Rp)</label>
        <input id="goal-amount" name="amount" type="number" min="1000" step="1000" value="50000" required></div>
        <button class="btn amber" type="submit">Masukkan ke Dana Baterai</button>
        <p class="muted">Uang diambil dari “sisa di amplop” secara catatan — jumlah ini juga
        menaikkan Dana Baterai di halaman Amplop.</p>
      </form>
      <h2 style="margin-top:18px">Hitung-hitungan jujur</h2>
      <p>Satu kemenangan bounty top-10 membayar $5 ≈ ${formatRp(5 * USD_TO_IDR)}.
      Untuk menutup kekurangan ${formatRp(goalRemaining(g))} butuh
      <strong>±${winsNeeded(g, USD_TO_IDR)} kemenangan $5</strong>.</p>
      <p>Dengan 0 kemenangan dari 43 entri sejauh ini, rencana cadangan: sisihkan
      ${formatRp(50000)} per minggu → baterai lunas dalam
      <strong>${Math.ceil(goalRemaining(g) / 50000)} minggu</strong>.</p>
    </section>
    <section class="card">
      <h2>Tonggak (milestone)</h2>
      <ul class="checklist">${milestones}</ul>
      <p class="muted">Tonggak tercoret otomatis begitu tabungan melewatinya.</p>
    </section>
  </div>`;
}

export function renderMonth(state) {
  const weeks = weeklyEntries(state);
  const maxW = Math.max(...weeks.map((w) => w.count), 1);
  const byDay = entriesByDay(state);
  // November 2026 starts on a Sunday (1 Nov 2026 = Sunday).
  const daysInMonth = 30;
  const cells = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
    .map((d) => `<span class="dow">${d}</span>`).join('');
  let dayCells = '';
  for (let d = 1; d <= daysInMonth; d++) {
    const key = '2026-11-' + String(d).padStart(2, '0');
    const c = byDay[key] || 0;
    dayCells += `<div class="day ${c ? 'has' : ''}">${d}${c ? `<span class="cnt">${c} entri</span>` : ''}</div>`;
  }
  const income = sumIncomeUsd(state);
  const budget = sumBudgetRp(state);
  return `
  <div class="page-head">
    <h1>Bulan ini — ${MONTH_LABEL}</h1>
    <p>Sebulan penuh dalam satu layar: entri bounty per minggu, kalender hari, dan
    perbandingan rencana lawan kenyataan.</p>
  </div>
  <div class="kpis">
    <div class="kpi alert"><div class="kpi-label">Pemasukan November</div>
      <div class="kpi-value zero">${formatUsd(income)}</div>
      <div class="kpi-sub">${countEntries(state)} entri, 0 menang</div></div>
    <div class="kpi"><div class="kpi-label">Rencana November</div>
      <div class="kpi-value">${formatRpShort(budget)}</div>
      <div class="kpi-sub">4 amplop</div></div>
    <div class="kpi warn"><div class="kpi-label">Dana Baterai</div>
      <div class="kpi-value">${goalProgress(state.goal)}%</div>
      <div class="kpi-sub">${formatRp(state.goal.savedRp)} dari ${formatRp(state.goal.targetRp)}</div></div>
    <div class="kpi"><div class="kpi-label">Entri tersibuk</div>
      <div class="kpi-value">${Math.max(...weeks.map((w) => w.count))} / mg</div>
      <div class="kpi-sub">minggu 16–22 Nov</div></div>
  </div>
  <div class="grid two">
    <section class="card">
      <h2>Entri bounty per minggu</h2>
      <div class="bars">${barRows(
        weeks.map((w) => ({ label: w.label, value: w.count, color: '#1f5138' })),
        maxW, (v) => v + ' entri',
      )}</div>
      <p class="muted">Total ${countEntries(state)} entri dalam 16 hari (14–29 Nov) —
      rata-rata ±${(countEntries(state) / 16).toFixed(1)} entri per hari, semuanya $0.</p>
    </section>
    <section class="card">
      <h2>Kalender November 2026</h2>
      <p class="muted">Hari berwarna = ada entri bounty. Hari kosong = tidak ada pemasukan dicatat.</p>
      <div class="month-grid">${cells}${dayCells}</div>
    </section>
  </div>
  <section class="card" style="margin-top:16px">
    <h2>Rencana lawan kenyataan</h2>
    <table><thead><tr><th>Pos</th><th>Rencana</th><th class="num">Nyata</th><th>Selisih</th></tr></thead>
    <tbody>
      <tr><td>Pemasukan bounty</td><td>${formatUsd(0)} (harapan)</td><td class="num">${formatUsd(income)}</td><td>Sesuai harapan: $0</td></tr>
      <tr><td>Amplop Makan</td><td>${formatRp(1200000)}</td><td class="num">${formatRp(0)}</td><td>Belum ada belanja tercatat</td></tr>
      <tr><td>Dana Baterai</td><td>${formatRp(state.goal.targetRp)}</td><td class="num">${formatRp(state.goal.savedRp)}</td><td>Kurang ${formatRp(goalRemaining(state.goal))}</td></tr>
      <tr><td>Baterai — status toko</td><td>Terbeli</td><td class="num">Pending</td><td>Menunggu dana</td></tr>
    </tbody></table>
    <p class="muted">Kesimpulan bulan ini: pengeluaran tertahan karena tidak ada pemasukan —
    bukan karena hemat. Bulan depan dimulai dari Dana Baterai, bukan dari nol lagi.</p>
  </section>`;
}
