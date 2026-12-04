// Pure business-ledger helpers. No network, no fake transactions.
export const LEDGER_KINDS = ['income', 'expense'];
export const DEFAULT_CURRENCY = 'USD';
const MAX_LABEL = 120;
const MAX_NOTE = 300;

export function normalizeCurrency(value) {
  const code = String(value || '').trim().toUpperCase();
  return /^[A-Z]{3}$/.test(code) ? code : DEFAULT_CURRENCY;
}

export function parseAmount(value) {
  const text = String(value === null || value === undefined ? '' : value).replace(/[,\s]/g, '');
  if (!/^\d+(\.\d+)?$/.test(text)) throw new Error('Enter an amount greater than zero.');
  const parts = text.split('.');
  const centsText = (parts[1] || '') + '00';
  let cents = Number(parts[0]) * 100 + Number(centsText.slice(0, 2));
  if (Number(centsText.charAt(2) || '0') >= 5) cents += 1;
  if (!Number.isSafeInteger(cents) || cents <= 0) throw new Error('Enter an amount greater than zero.');
  return cents / 100;
}

export function normalizeDate(value) {
  const text = String(value || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) throw new Error('Date must use YYYY-MM-DD.');
  const parsed = new Date(text + 'T00:00:00Z');
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== text) {
    throw new Error('That date does not exist.');
  }
  return text;
}

function newId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') return globalThis.crypto.randomUUID();
  return 'entry-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
}

export function createEntry(input = {}) {
  const kind = String(input.kind || '').trim().toLowerCase();
  if (!LEDGER_KINDS.includes(kind)) throw new Error('Entry type must be income or expense.');
  const label = String(input.label || '').trim().slice(0, MAX_LABEL);
  if (!label) throw new Error('Add a short label for this entry.');
  return {
    id: typeof input.id === 'string' && input.id ? input.id : newId(),
    kind,
    label,
    amount: parseAmount(input.amount),
    currency: normalizeCurrency(input.currency),
    date: normalizeDate(input.date),
    note: String(input.note || '').trim().slice(0, MAX_NOTE),
    createdAt: typeof input.createdAt === 'string' && input.createdAt ? input.createdAt : new Date().toISOString(),
  };
}

export function normalizeEntries(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const out = [];
  for (const item of raw) {
    try {
      const entry = createEntry(item);
      if (seen.has(entry.id)) continue;
      seen.add(entry.id);
      out.push(entry);
    } catch {
      // Skip malformed legacy rows instead of failing the whole ledger.
    }
  }
  return out.sort((a, b) => b.date.localeCompare(a.date) || String(b.createdAt).localeCompare(String(a.createdAt)));
}

export function summarizeLedger(entries) {
  const byCurrency = {};
  for (const entry of Array.isArray(entries) ? entries : []) {
    if (!entry || !LEDGER_KINDS.includes(entry.kind)) continue;
    const bucket = byCurrency[entry.currency] || { income: 0, expenses: 0, net: 0, count: 0 };
    const amount = Number(entry.amount) || 0;
    if (entry.kind === 'income') bucket.income += amount;
    else bucket.expenses += amount;
    bucket.net = bucket.income - bucket.expenses;
    bucket.count += 1;
    byCurrency[entry.currency] = bucket;
  }
  for (const key of Object.keys(byCurrency)) {
    byCurrency[key].income = Math.round(byCurrency[key].income * 100) / 100;
    byCurrency[key].expenses = Math.round(byCurrency[key].expenses * 100) / 100;
    byCurrency[key].net = Math.round(byCurrency[key].net * 100) / 100;
  }
  return { byCurrency, count: Array.isArray(entries) ? entries.length : 0 };
}

function csvCell(value) {
  let text = String(value === null || value === undefined ? '' : value);
  // Neutralise spreadsheet formula injection before quoting.
  if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
  return /[",\n\r]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

export function toCsv(entries) {
  const header = ['Date', 'Kind', 'Label', 'Amount', 'Currency', 'Note'];
  const rows = (Array.isArray(entries) ? entries : []).map((entry) => [
    entry.date,
    entry.kind,
    entry.label,
    Number(entry.amount).toFixed(2),
    entry.currency,
    entry.note || '',
  ].map(csvCell).join(','));
  return [header.join(','), ...rows].join('\n');
}
