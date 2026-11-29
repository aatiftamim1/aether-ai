// PROJECT 3 connect layer (Project 2 §final). Honest: real backend when
// configured via VITE_API_BASE; otherwise offline + local-first. NOT tested
// against a real backend. NO secrets here. Keys live server-side (Project 3).

export function backendConfigured() {
  return Boolean(import.meta.env && import.meta.env.VITE_API_BASE);
}

export const API_BASE = (import.meta.env && import.meta.env.VITE_API_BASE) || '';

/** Call a Project 3 secure API. Returns honest result; never fakes success. */
export async function api(path, { method = 'GET', body, headers, token } = {}) {
  if (!backendConfigured()) return { ok: false, offline: true, error: 'backend not configured (Project 3); using local-first mode' };
  try {
    const r = await fetch(API_BASE + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await r.json().catch(() => null);
    return { ok: r.ok, status: r.status, data };
  } catch (e) { return { ok: false, offline: true, error: String(e?.message || e) }; }
}

/** Health check; false when unconfigured/unreachable. */
export async function ping() {
  if (!backendConfigured()) return false;
  try { const r = await fetch(API_BASE + '/health'); return r.ok; } catch { return false; }
}
