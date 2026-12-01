import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import worker from './index.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const wrangler = read('../wrangler.toml');
const pkg = JSON.parse(read('../package.json'));

const call = (path, method = 'GET', env = {}) =>
  worker.fetch(new Request(`https://aether-ai.workers.dev${path}`, { method }), env, {});

describe('AETHER AI Cloudflare AI Worker', () => {
  it('has a Workers AI binding for production and isolated previews', () => {
    expect(wrangler).toContain('name = "aether-ai"');
    expect(wrangler).toContain('main = "worker/index.js"');
    expect(wrangler).toContain('[ai]');
    expect(wrangler).toContain('[previews.ai]');
    expect(pkg.scripts['deploy:worker']).toContain('wrangler deploy');
  });

  it('returns a real health payload without invoking inference', async () => {
    const res = await call('/health');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('application/json');
    expect(res.headers.get('cache-control')).toBe('no-store');
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.service).toBe('aether-ai');
    expect(body.version).toBe('1.1.0');
    expect(body.provider).toBe('cloudflare-workers-ai');
    expect(body.model).toBe('@cf/meta/llama-3.1-8b-instruct-fp8-fast');
    expect(body.capabilities.toolCalling).toBe(false);
    expect(Number.isNaN(Date.parse(body.time))).toBe(false);
  });

  it('documents the real endpoint and free-tier no-paid-fallback behavior', async () => {
    const res = await call('/');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.endpoints).toEqual(['GET /', 'GET /health', 'POST /chat']);
    expect(body.provider).toBe('cloudflare-workers-ai');
    expect(body.note).toContain('No paid fallback');
  });

  it('rejects unauthenticated chat before invoking Workers AI', async () => {
    let modelCalled = false;
    const res = await worker.fetch(new Request('https://aether-ai.workers.dev/chat', {
      method: 'POST',
      headers: { Origin: 'https://aether-ai-coi.pages.dev', 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'user', content: 'hello' }] }),
    }), { AI: { run: async () => { modelCalled = true; throw new Error('should not run'); } } });
    expect(res.status).toBe(401);
    expect((await res.json()).code).toBe('AUTH_REQUIRED');
    expect(modelCalled).toBe(false);
    expect(res.headers.get('access-control-allow-origin')).toBe('https://aether-ai-coi.pages.dev');
  });

  it('rejects unapproved origins before inference', async () => {
    let modelCalled = false;
    const res = await worker.fetch(new Request('https://aether-ai.workers.dev/chat', {
      method: 'POST',
      headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'user', content: 'hello' }] }),
    }), { AI: { run: async () => { modelCalled = true; throw new Error('should not run'); } } });
    expect(res.status).toBe(403);
    expect(modelCalled).toBe(false);
  });

  it('handles preflight only for the allowed Pages origin', async () => {
    const res = await worker.fetch(new Request('https://aether-ai.workers.dev/chat', {
      method: 'OPTIONS',
      headers: { Origin: 'https://aether-ai-coi.pages.dev' },
    }), {});
    expect(res.status).toBe(204);
    expect(res.headers.get('access-control-allow-origin')).toBe('https://aether-ai-coi.pages.dev');
  });

  it('uses configured service name and rejects invalid calls', async () => {
    const health = await call('/health', 'GET', { SERVICE_NAME: 'aether-ai-edge' });
    expect((await health.json()).service).toBe('aether-ai-edge');
    expect((await call('/not-a-route')).status).toBe(404);
    expect((await call('/health', 'POST')).status).toBe(405);
  });
});
