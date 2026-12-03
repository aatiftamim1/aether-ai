import { describe, expect, it } from 'vitest';
import { MAX_AGENT_RUNS, normalizeAgentRuns } from './agentRunHistory.js';

describe('agentRunHistory', () => {
  it('normalizes and bounds run summaries', () => {
    const runs = normalizeAgentRuns(Array.from({ length: MAX_AGENT_RUNS + 5 }, (_, i) => ({
      id: 'r' + i, agentName: 'A', goal: 'g', ok: true, steps: i, toolCalls: 1, createdAt: '2026-01-01T00:00:00Z',
    })));
    expect(runs).toHaveLength(MAX_AGENT_RUNS);
    expect(runs[0].id).toBe('r0');
  });

  it('handles malformed input safely', () => {
    expect(normalizeAgentRuns(null)).toEqual([]);
    const [run] = normalizeAgentRuns([{ agentName: 'Bot', ok: false, error: 'boom', steps: '2', toolCalls: '3' }]);
    expect(run.agentName).toBe('Bot');
    expect(run.ok).toBe(false);
    expect(run.steps).toBe(2);
    expect(run.toolCalls).toBe(3);
  });
});
