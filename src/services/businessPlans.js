// Pure business plan helpers. Saved per account through user_settings; no fake data.
export const PLAN_STATUSES = ['idea', 'active', 'paused', 'done'];
const MAX_NAME = 120;
const MAX_GOAL = 500;
const MAX_NOTE = 600;

function newId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') return globalThis.crypto.randomUUID();
  return 'plan-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
}

function cleanText(value, max, fallback = '') {
  const text = String(value === null || value === undefined ? '' : value).trim().slice(0, max);
  return text || fallback;
}

export function parseBudget(value) {
  const text = String(value === null || value === undefined ? '' : value).replace(/[,\s]/g, '').trim();
  if (!text) return null;
  if (!/^\d+(\.\d+)?$/.test(text)) throw new Error('Budget must be a positive number.');
  const amount = Math.round(Number(text) * 100) / 100;
  if (!Number.isFinite(amount) || amount < 0) throw new Error('Budget must be a positive number.');
  return amount;
}

export function createPlan(input = {}) {
  const name = cleanText(input.name, MAX_NAME);
  if (!name) throw new Error('Add a plan name.');
  const status = String(input.status || 'idea').trim().toLowerCase();
  if (!PLAN_STATUSES.includes(status)) throw new Error('Invalid plan status.');
  return {
    id: typeof input.id === 'string' && input.id ? input.id : newId(),
    name,
    goal: cleanText(input.goal, MAX_GOAL),
    budget: parseBudget(input.budget),
    currency: /^[A-Z]{3}$/.test(String(input.currency || '').trim().toUpperCase()) ? String(input.currency).trim().toUpperCase() : 'USD',
    status,
    note: cleanText(input.note, MAX_NOTE),
    createdAt: typeof input.createdAt === 'string' && input.createdAt ? input.createdAt : new Date().toISOString(),
    updatedAt: typeof input.updatedAt === 'string' && input.updatedAt ? input.updatedAt : new Date().toISOString(),
  };
}

export function normalizePlans(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const out = [];
  for (const item of raw) {
    try {
      const plan = createPlan(item);
      if (seen.has(plan.id)) continue;
      seen.add(plan.id);
      out.push(plan);
    } catch {
      // Skip malformed rows; do not fail the whole collection.
    }
  }
  return out.sort((a, b) => String(b.updatedAt || b.createdAt).localeCompare(String(a.updatedAt || a.createdAt)));
}
