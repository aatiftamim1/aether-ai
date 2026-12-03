import { describe, expect, it } from 'vitest';
import { createPlan, normalizePlans, parseBudget } from './businessPlans.js';

describe('businessPlans', () => {
  it('creates a valid plan and normalizes currency/status', () => {
    const plan = createPlan({ name: 'Launch', goal: 'Ship MVP', budget: '1200.5', currency: 'usd', status: 'active' });
    expect(plan.name).toBe('Launch');
    expect(plan.budget).toBe(1200.5);
    expect(plan.currency).toBe('USD');
    expect(plan.status).toBe('active');
    expect(plan.id).toBeTruthy();
  });

  it('rejects invalid plans', () => {
    expect(() => createPlan({ name: '' })).toThrow(/plan name/);
    expect(() => createPlan({ name: 'X', status: 'bad' })).toThrow(/status/);
    expect(() => parseBudget('-1')).toThrow(/positive/);
    expect(parseBudget('')).toBeNull();
  });

  it('normalizes, de-duplicates and skips malformed rows', () => {
    const plans = normalizePlans([
      { id: '1', name: 'A', status: 'idea', updatedAt: '2026-01-01T00:00:00Z' },
      { id: '1', name: 'A dup', status: 'idea' },
      { bad: true },
      { id: '2', name: 'B', status: 'done', updatedAt: '2026-02-01T00:00:00Z' },
    ]);
    expect(plans.map((p) => p.id)).toEqual(['2', '1']);
  });
});
