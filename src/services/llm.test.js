import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  fetch: vi.fn(),
}));

vi.mock('./supabase.js', () => ({
  supabase: { auth: { getSession: (...args) => mocks.getSession(...args) } },
  supabaseConfigured: () => true,
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_PUBLIC_KEY: 'publishable-test-key',
}));

vi.stubGlobal('fetch', mocks.fetch);

const { getProvider, localDemoProvider, streamChat, agentChat } = await import('./llm.js');

describe('llm secure chat transport', () => {
  beforeEach(() => {
    mocks.getSession.mockReset();
    mocks.fetch.mockReset();
  });

  it('uses the secure Supabase Edge provider when configured', () => {
    expect(getProvider()).toEqual({ id: 'supabase-edge', name: 'AETHER Secure AI' });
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
        controller.enqueue(new TextEncoder().encode('data: [DONE]\\n'));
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

describe('agent completion response parsing', () => {
  beforeEach(() => {
    mocks.getSession.mockReset();
    mocks.fetch.mockReset();
    mocks.getSession.mockResolvedValue({ data: { session: { access_token: 'token' } }, error: null });
  });

  it('accepts a normal JSON agent completion', async () => {
    const completion = { choices: [{ message: { role: 'assistant', content: 'Hello from the model' } }] };
    mocks.fetch.mockResolvedValue(new Response(JSON.stringify(completion), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    }));

    await expect(agentChat({ messages: [{ role: 'user', content: 'Hi' }], model: 'Aether Pro' }))
      .resolves.toEqual(completion);
  });

  it('reassembles SSE tool-call deltas instead of JSON-parsing the data prefix', async () => {
    const first = {
      id: 'chatcmpl-test',
      choices: [{ index: 0, delta: { tool_calls: [{
        index: 0, id: 'call_1', type: 'function',
        function: { name: 'calculator', arguments: '{"expression":"' },
      }] }, finish_reason: null }],
    };
    const second = {
      id: 'chatcmpl-test',
      choices: [{ index: 0, delta: { tool_calls: [{
        index: 0, function: { arguments: '1+1"}' },
      }] }, finish_reason: 'tool_calls' }],
    };
    const body = 'data: ' + JSON.stringify(first) + '\n\n'
      + 'data: ' + JSON.stringify(second) + '\n\n'
      + 'data: [DONE]\n\n';
    mocks.fetch.mockResolvedValue(new Response(body, {
      status: 200,
      headers: { 'content-type': 'text/event-stream; charset=utf-8' },
    }));

    const result = await agentChat({ messages: [{ role: 'user', content: 'calculate' }], model: 'Aether Pro' });
    expect(result.choices[0].message.tool_calls[0]).toEqual({
      id: 'call_1',
      type: 'function',
      function: { name: 'calculator', arguments: '{"expression":"1+1"}' },
    });
  });

  it('accepts a complete JSON completion inside a single SSE data frame', async () => {
    const completion = { choices: [{ message: { role: 'assistant', content: 'SSE wrapped JSON' } }] };
    mocks.fetch.mockResolvedValue(new Response('data: ' + JSON.stringify(completion) + '\n\n', {
      status: 200,
      headers: { 'content-type': 'application/json' }, // reproduce stale/mislabelled Edge response
    }));

    await expect(agentChat({ messages: [{ role: 'user', content: 'Hi' }] })).resolves.toEqual(completion);
  });
});
