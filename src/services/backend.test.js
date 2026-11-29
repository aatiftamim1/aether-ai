import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);

async function loadBackend() {
  vi.resetModules();
  return await import('./backend.js');
}

describe('backend service', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('is unconfigured by default and exposes an empty API base', async () => {
    const { backendConfigured, API_BASE } = await loadBackend();
    expect(backendConfigured()).toBe(false);
    expect(API_BASE).toBe('');
  });

  it('returns an honest offline result when the backend is not configured', async () => {
    const { api } = await loadBackend();
    const result = await api('/health', { method: 'POST', body: { ok: true }, token: 'secret-token' });
    expect(result).toMatchObject({ ok: false, offline: true });
    expect(result.error).toContain('backend not configured');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reports false for ping when the backend is not configured', async () => {
    const { ping } = await loadBackend();
    await expect(ping()).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('calls a configured backend with method, JSON body, and bearer token', async () => {
    vi.stubEnv('VITE_API_BASE', 'https://api.example.com');
    const { api } = await loadBackend();
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ message: 'pong' }),
    });

    const result = await api('/health', { method: 'POST', body: { check: true }, token: 'token-123' });

    expect(result).toEqual({ ok: true, status: 200, data: { message: 'pong' } });
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.com/health', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer token-123' },
      body: JSON.stringify({ check: true }),
    });
  });

  it('returns null data when a configured backend response is not JSON', async () => {
    vi.stubEnv('VITE_API_BASE', 'https://api.example.com');
    const { api } = await loadBackend();
    fetchMock.mockResolvedValue({
      ok: false,
      status: 502,
      json: async () => {
        throw new Error('not json');
      },
    });

    const result = await api('/health');

    expect(result).toEqual({ ok: false, status: 502, data: null });
  });

  it('returns an honest network error when a configured backend is unreachable', async () => {
    vi.stubEnv('VITE_API_BASE', 'https://api.example.com');
    const { api } = await loadBackend();
    fetchMock.mockRejectedValue(new Error('network down'));

    const result = await api('/health');

    expect(result).toMatchObject({ ok: false, offline: true, error: 'network down' });
  });

  it('pings a configured backend through /health', async () => {
    vi.stubEnv('VITE_API_BASE', 'https://api.example.com');
    const { ping } = await loadBackend();
    fetchMock.mockResolvedValue({ ok: true, status: 200 });

    await expect(ping()).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.com/health');
  });
});
