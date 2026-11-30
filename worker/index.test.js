import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import worker from './index.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const wrangler = read('../wrangler.toml');
const pkg = JSON.parse(read('../package.json'));

const call = (path, method = 'GET', env = {}) =>
  worker.fetch(new Request(`https://aether-ai.workers.dev${path}`, { method }), env, {});

describe('AETHER AI edge health Worker', () => {
  it('has a deployable Workers Builds entrypoint', () => {
    expect(wrangler).toContain('name = "aether-ai"');
    expect(wrangler).toContain('main = "worker/index.js"');
    expect(wrangler).toContain('compatibility_date = "2026-11-30"');
    expect(pkg.scripts['deploy:worker']).toContain('wrangler deploy');
  });

  it('returns a real live health payload', async () => {
    const res = await call('/health');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('application/json');
    expect(res.headers.get('cache-control')).toBe('no-store');
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.service).toBe('aether-ai');
    expect(body.version).toBe('1.0.0');
    expect(Number.isNaN(Date.parse(body.time))).toBe(false);
  });

  it('documents only its real endpoints at the root', async () => {
    const res = await call('/');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.endpoints).toEqual(['GET /', 'GET /health']);
    expect(body.note).toContain('Cloudflare Pages');
  });

  it('uses the configured service name and rejects invalid calls', async () => {
    const health = await call('/health', 'GET', { SERVICE_NAME: 'aether-ai-edge' });
    expect((await health.json()).service).toBe('aether-ai-edge');

    const missing = await call('/not-a-route');
    expect(missing.status).toBe(404);
    const wrongMethod = await call('/health', 'POST');
    expect(wrongMethod.status).toBe(405);
  });
});
