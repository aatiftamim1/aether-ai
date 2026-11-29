// Tiny local persistence. Frontend-only stand-in; swapped for Project 3 DB in Project 3.
// NOT a backend. Nothing leaves the browser.

const NS = 'aether.';

export function loadJSON(key, fallback) {
  try { const v = localStorage.getItem(NS + key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}

export function saveJSON(key, value) {
  try { localStorage.setItem(NS + key, JSON.stringify(value)); return true; } catch { return false; }
}

export function remove(key) { try { localStorage.removeItem(NS + key); return true; } catch { return false; } }

export function uid(prefix = 'id') { return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`; }
