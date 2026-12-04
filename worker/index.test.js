import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from './index.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const wrangler = read('../wrangler.toml');
const pkg = JSON.parse(read('../package.json'));
const ORIGIN = 'https://aether-ai-coi.pages.dev';
const call = (path, method = 'GET', body, headers = {}, env = {}) =>
  worker.fetch(new Request('https://aether-ai-preview.workers.dev' + path, {
    method,
    headers: { Origin: ORIGIN, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }), env);

afterEach(() => vi.unstubAllGlobals());

describe('AETHER AI Cloudflare Workers AI preview', () => {
  it('keeps the existing Workers entrypoint and declares its AI binding', () => {
    expect(wrangler).toContain('name = "aether-ai"');
    expect(wrangler).toContain('main = "worker/index.js"');
    expect(wrangler).toContain('[ai]');
    expect(wrangler).toContain('binding = "AI"');
    expect(pkg.scripts['deploy:worker']).toContain('wrangler deploy');
  });

  it('exposes real health and model capability metadata', async () => {
    const health = await call('/health');
    expect(health.status).toBe(200);
    const data = await health.json();
    expect(data.ok).toBe(true);
    expect(data.provider).toBe('cloudflare-workers-ai');
    expect(data.capabilities.streaming).toBe(true);
    expect(data.capabilities.vision).toBe(false);
    expect(Number.isNaN(Date.parse(data.time))).toBe(false);

    const models = await call('/models');
    expect(models.status).toBe(200);
    expect((await models.json()).data[0].id).toBe('@cf/meta/llama-3.1-8b-instruct-fast');
  });

  it('rejects untrusted origins and unauthenticated chat', async () => {
    const badOrigin = await worker.fetch(new Request('https://aether-ai-preview.workers.dev/chat', {
      method: 'POST', headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'user', content: 'hello' }] }),
    }), { AI: { run: vi.fn() } });
    expect(badOrigin.status).toBe(403);

    const unauthenticated = await call('/chat', 'POST', { messages: [{ role: 'user', content: 'hello' }] }, {}, { AI: { run: vi.fn() } });
    expect(unauthenticated.status).toBe(401);
  });

  it('validates messages before consuming quota or invoking the model', async () => {
    const run = vi.fn();
    const response = await call('/chat', 'POST', { messages: [{ role: 'user', content: ['not text'] }] }, {}, { AI: { run } });
    expect(response.status).toBe(400);
    expect(run).not.toHaveBeenCalled();
  });

  it('authenticates, consumes caller quota, and converts model SSE into OpenAI SSE', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'user-1' }), { status: 200 }))
      .mockResolvedValueOnce(new Response('true', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const modelStream = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('data: {"response":"Hello"}\n\n'));
        controller.close();
      },
    });
    const run = vi.fn().mockResolvedValue(modelStream);
    const response = await call('/chat', 'POST', { messages: [{ role: 'user', content: 'hello' }], stream: true }, {
      Authorization: 'Bearer valid-session-token',
      apikey: 'sb_publishable_public-key',
    }, { AI: { run } });

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toContain('/auth/v1/user');
    expect(fetchMock.mock.calls[1][0]).toContain('/rest/v1/rpc/consume_chat_quota');
    expect(run).toHaveBeenCalledWith('@cf/meta/llama-3.1-8b-instruct-fast', expect.objectContaining({ stream: true }));
    const stream = await response.text();
    expect(stream).toContain('"delta":{"content":"Hello"}');
    expect(stream).toContain('data: [DONE]');
  });

  it('never calls Workers AI when quota cannot be verified', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response('{}', { status: 200 })).mockResolvedValueOnce(new Response('false', { status: 200 })));
    const run = vi.fn();
    const response = await call('/chat', 'POST', { messages: [{ role: 'user', content: 'hello' }] }, {
      Authorization: 'Bearer valid-session-token', apikey: 'sb_publishable_public-key',
    }, { AI: { run } });
    expect(response.status).toBe(429);
    expect(run).not.toHaveBeenCalled();
  });
});
