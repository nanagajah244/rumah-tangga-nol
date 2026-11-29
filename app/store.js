// store.js — one job: keep the household's numbers between visits.
// localStorage first; if the host blocks storage (or cookies/storage are off),
// fall back to memory so the site still works for the whole visit. Never
// touches document.cookie and never talks to a network.

import { seedState } from './data.js';

const KEY = 'rumah-tangga-nol-v1';
let memoryCopy = null;
let storageWorks = null;

function storageAvailable() {
  if (storageWorks !== null) return storageWorks;
  try {
    window.localStorage.setItem('__nol_test__', '1');
    window.localStorage.removeItem('__nol_test__');
    storageWorks = true;
  } catch (e) {
    storageWorks = false;
  }
  return storageWorks;
}

export function loadState() {
  if (storageAvailable()) {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === 1 && Array.isArray(parsed.transactions)) {
          return parsed;
        }
      }
    } catch (e) {
      // Corrupt or unreadable saved data: start fresh below.
    }
  }
  if (memoryCopy) return memoryCopy;
  memoryCopy = seedState();
  return memoryCopy;
}

export function saveState(state) {
  memoryCopy = state;
  if (storageAvailable()) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
      return 'tersimpan';
    } catch (e) {
      return 'memori saja';
    }
  }
  return 'memori saja';
}

export function resetState() {
  memoryCopy = seedState();
  if (storageAvailable()) {
    try { window.localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
  }
  return memoryCopy;
}
