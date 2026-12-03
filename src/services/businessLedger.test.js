import { describe, expect, it } from 'vitest';
import { createEntry, normalizeEntries, parseAmount, summarizeLedger, toCsv } from './businessLedger.js';

describe('businessLedger', () => {
  it('parses positive amounts and rejects invalid ones', () => {
    expect(parseAmount('1,250.555')).toBe(1250.56);
    expect(() => parseAmount('0')).toThrow(/greater than zero/);
    expect(() => parseAmount('abc')).toThrow(/greater than zero/);
    expect(() => parseAmount('')).toThrow(/greater than zero/);
  });

  it('creates normalized entries and validates kind and date', () => {
    const entry = createEntry({
      kind: 'income', label: '  Retainer  ', amount: '500',
      currency: 'usd', date: '2026-02-01', note: '  deposit ',
    });
    expect(entry.kind).toBe('income');
    expect(entry.label).toBe('Retainer');
    expect(entry.amount).toBe(500);
    expect(entry.currency).toBe('USD');
    expect(entry.date).toBe('2026-02-01');
    expect(entry.note).toBe('deposit');
    expect(entry.id).toBeTruthy();

    expect(() => createEntry({ kind: 'refund', label: 'x', amount: '5', currency: 'usd', date: '2026-02-01' })).toThrow(/income or expense/);
    expect(() => createEntry({ kind: 'income', label: '', amount: '5', currency: 'usd', date: '2026-02-01' })).toThrow(/label/);
    expect(() => createEntry({ kind: 'income', label: 'x', amount: '5', currency: 'usd', date: '02/01/2026' })).toThrow(/YYYY-MM-DD/);
    expect(() => createEntry({ kind: 'income', label: 'x', amount: '5', currency: 'usd', date: '2026-02-31' })).toThrow(/does not exist/);
  });

  it('drops malformed stored rows and de-duplicates ids', () => {
    const first = createEntry({ id: 'same', kind: 'income', label: 'A', amount: '10', currency: 'usd', date: '2026-01-01' });
    const rows = normalizeEntries([
      first,
      { ...first, label: 'Duplicate id' },
      { kind: 'income', label: 'Bad amount', amount: '0', currency: 'usd', date: '2026-01-02' },
      { kind: 'income', label: 'Bad date', amount: '10', currency: 'usd', date: 'nope' },
      null,
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0].label).toBe('A');
  });

  it('summarizes per currency and exports escaped CSV', () => {
    const entries = [
      createEntry({ kind: 'income', label: 'Client "A"', amount: '1000', currency: 'usd', date: '2026-02-01' }),
      createEntry({ kind: 'expense', label: 'Hosting', amount: '100', currency: 'usd', date: '2026-02-02' }),
      createEntry({ kind: 'income', label: 'Euro client', amount: '500', currency: 'eur', date: '2026-02-03' }),
    ];
    const summary = summarizeLedger(entries);
    expect(summary.byCurrency.USD).toEqual({ income: 1000, expenses: 100, net: 900, count: 2 });
    expect(summary.byCurrency.EUR.net).toBe(500);
    expect(summary.count).toBe(3);

    const csv = toCsv(entries);
    expect(csv.split('\n')[0]).toBe('Date,Kind,Label,Amount,Currency,Note');
    expect(csv).toContain('"Client ""A"""');
    expect(csv).toContain('2026-02-01,income,"Client ""A"""');
    const injected = toCsv([createEntry({ kind: 'expense', label: '=HYPERLINK("http://x")', amount: '1', currency: 'usd', date: '2026-02-02' })]);
    expect(injected).toContain("'=HYPERLINK");
  });
});
