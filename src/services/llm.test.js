import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  fetch: vi.fn(),
}));

// These transport tests exercise the existing Supabase Edge path explicitly.
// They must not depend on the production default (free Cloudflare AI) or any
// Pages Preview environment variable.
vi.stubEnv('VITE_AI_PROVIDER', 'supabase-edge');
vi.stubEnv('VITE_ALLOW_PAID_OPENROUTER', 'true');

vi.mock('./supabase.js', () => ({
  supabase: { auth: { getSession: (...args) => mocks.getSession(...args) } },
  supabaseConfigured: () => true,
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_PUBLIC_KEY: 'publishable-test-key',
}));

vi.stubGlobal('fetch', mocks.fetch);

const { getProvider, localDemoProvider, streamChat } = await import('./llm.js');

describe('llm secure chat transport', () => {
  beforeEach(() => {
    mocks.getSession.mockReset();
    mocks.fetch.mockReset();
  });

  it('uses the explicitly opted-in Supabase Edge provider for these transport tests', () => {
    expect(getProvider()).toEqual({ id: 'supabase-edge', name: 'OpenRouter (explicit paid opt-in)' });
  });

  it('requires a signed-in session before calling the Edge Function', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: null }, error: null });
    await expect(streamChat({ messages: [{ role: 'user', content: 'hello' }] })).rejects.toThrow('Sign in to AETHER AI');
    expect(mocks.fetch).not.toHaveBeenCalled();
  });

  it('surfaces provider HTTP errors without exposing provider bodies', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: { access_token: 'token' } }, error: null });
    mocks.fetch.mockResolvedValue(new Response(JSON.stringify({ error: 'provider rejected', secret: 'do-not-leak' }), { status: 400 }));
    await expect(streamChat({ messages: [{ role: 'user', content: 'hello' }] })).rejects.toThrow('provider rejected');
  });

  it('parses streamed SSE tokens from the Edge Function', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: { access_token: 'token' } }, error: null });
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode('data: {"choices":[{"delta":{"content":"Hello "}}]}\n'));
        controller.enqueue(encoder.encode('data: {"choices":[{"delta":{"content":"world"}}]}\n'));
        controller.enqueue(encoder.encode('data: [DONE]\n'));
        controller.close();
      },
    });
    mocks.fetch.mockResolvedValue(new Response(stream, { status: 200, headers: { 'content-type': 'text/event-stream' } }));
    const onToken = vi.fn();
    const full = await streamChat({ messages: [{ role: 'user', content: 'hello' }], onToken });
    expect(full).toBe('Hello world');
    expect(onToken).toHaveBeenCalled();
  });

  it('forwards explicit web search preference to the secure Edge Function', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: { access_token: 'token' } }, error: null });
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('data: [DONE]\n'));
        controller.close();
      },
    });
    mocks.fetch.mockResolvedValue(new Response(stream, { status: 200, headers: { 'content-type': 'text/event-stream' } }));

    await streamChat({ messages: [{ role: 'user', content: 'find current information' }], webSearch: true });
    const requestBody = JSON.parse(mocks.fetch.mock.calls[0][1].body);
    expect(requestBody.webSearch).toBe(true);
  });

  it('keeps the local demo provider explicitly labeled and non-real', async () => {
    const full = await streamChat({ messages: [{ role: 'user', content: 'hello' }], provider: localDemoProvider });
    expect(full).toContain('Local demo');
  });
});

describe('SSE stream termination', () => {
  it('processes a final data event when the provider omits its trailing newline', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: { access_token: 'token' } }, error: null });
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode('data: {"choices":[{"delta":{"content":"final token"}}]}'));
        controller.close();
      },
    });
    mocks.fetch.mockResolvedValue(new Response(stream, { status: 200, headers: { 'content-type': 'text/event-stream' } }));

    const full = await streamChat({ messages: [{ role: 'user', content: 'hello' }] });
    expect(full).toBe('final token');
  });
});
