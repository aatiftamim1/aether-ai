// Persist bounded agent execution summaries in user_settings.preferences.
// Real runs only; no fake history. Stored per account under owner-only RLS.
import { loadPreferences, mergePreferences } from './userSettings.js';

export const MAX_AGENT_RUNS = 20;

function newId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') return globalThis.crypto.randomUUID();
  return 'run-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
}

export function normalizeAgentRuns(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item) => item && typeof item === 'object')
    .map((item) => ({
      id: typeof item.id === 'string' ? item.id : newId(),
      agentId: typeof item.agentId === 'string' ? item.agentId : '',
      agentName: String(item.agentName || 'Agent').slice(0, 120),
      goal: String(item.goal || '').slice(0, 240),
      ok: item.ok !== false,
      steps: Number.isFinite(Number(item.steps)) ? Math.max(0, Math.floor(Number(item.steps))) : 0,
      toolCalls: Number.isFinite(Number(item.toolCalls)) ? Math.max(0, Math.floor(Number(item.toolCalls))) : 0,
      error: typeof item.error === 'string' ? item.error.slice(0, 300) : '',
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
    }))
    .slice(0, MAX_AGENT_RUNS);
}

export async function listAgentRuns() {
  const context = await loadPreferences();
  return {
    userId: context.userId,
    runs: normalizeAgentRuns(context.preferences?.agentRuns),
  };
}

export async function recordAgentRun(run) {
  const context = await loadPreferences();
  if (!context.userId) return null;
  const entry = normalizeAgentRuns([{
    id: newId(),
    agentId: run?.agentId || '',
    agentName: run?.agentName || 'Agent',
    goal: run?.goal || '',
    ok: run?.ok !== false,
    steps: run?.steps || 0,
    toolCalls: run?.toolCalls || 0,
    error: run?.error || '',
    createdAt: new Date().toISOString(),
  }])[0];
  const next = normalizeAgentRuns([entry, ...(context.preferences?.agentRuns || [])]);
  await mergePreferences({ agentRuns: next }, { userId: context.userId });
  return entry;
}
