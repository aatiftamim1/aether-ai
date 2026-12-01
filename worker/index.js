// AETHER AI edge Worker: authenticated Cloudflare Workers AI text inference.
// Preview-first: production remains unchanged until a separate approved deploy.
// Uses the caller's Supabase JWT + public publishable key; never service-role.

const SERVICE = 'aether-ai';
const VERSION = '1.1.0';
const SUPABASE_URL = 'https://fjzdiezqninvwvbeulnf.supabase.co';
const MODEL = '@cf/meta/llama-3.1-8b-instruct-fp8-fast';
const MODEL_CAPABILITIES = Object.freeze({
  toolCalling: false,
  vision: false,
  webSearch: false,
  streaming: true,
});
const ALLOWED_ORIGIN_HOST = 'aether-ai-coi.pages.dev';

function originAllowed(origin) {
  if (!origin) return false;
  try {
    const url = new URL(origin);
    if (url.protocol !== 'https:') return false;
    return url.hostname === ALLOWED_ORIGIN_HOST || url.hostname.endsWith('.' + ALLOWED_ORIGIN_HOST);
  } catch {
    return false;
  }
}

function corsHeaders(origin) {
  const headers = new Headers({
    'Vary': 'Origin',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, apikey',
    'Access-Control-Max-Age': '600',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  });
  if (originAllowed(origin)) headers.set('Access-Control-Allow-Origin', origin);
  return headers;
}

function json(body, status = 200, origin = '') {
  const headers = corsHeaders(origin);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  return new Response(JSON.stringify(body), { status, headers });
}

function getBearer(request) {
  const header = request.headers.get('Authorization') || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match?.[1] || '';
}

async function authenticateAndConsumeQuota(request, origin) {
  const token = getBearer(request);
  const publishableKey = request.headers.get('apikey') || '';
  if (!token || !publishableKey) {
    return { response: json({ error: 'Sign in to AETHER AI before using Cloudflare AI.', code: 'AUTH_REQUIRED' }, 401, origin) };
  }
  if (token.length > 8192 || publishableKey.length > 1024) {
    return { response: json({ error: 'Invalid authentication headers.', code: 'AUTH_INVALID' }, 401, origin) };
  }

  const auth = await fetch(SUPABASE_URL + '/auth/v1/user', {
    method: 'GET',
    headers: { apikey: publishableKey, Authorization: 'Bearer ' + token },
  });
  if (!auth.ok) {
    return { response: json({ error: 'Supabase session is invalid or expired. Please sign in again.', code: 'AUTH_INVALID' }, 401, origin) };
  }

  // SECURITY INVOKER RPC: caller JWT keeps auth.uid() and existing RLS in force.
  // No service-role key and no quota bypass.
  const quota = await fetch(SUPABASE_URL + '/rest/v1/rpc/consume_chat_quota', {
    method: 'POST',
    headers: {
      apikey: publishableKey,
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
    },
    body: '{}',
  });
  if (!quota.ok) {
    return { response: json({ error: 'Unable to verify chat quota. Request was not sent to the model.', code: 'QUOTA_CHECK_FAILED' }, 503, origin) };
  }
  const allowed = await quota.json().catch(() => false);
  if (allowed !== true) {
    return { response: json({ error: 'Chat rate limit reached. Please wait before trying again.', code: 'CHAT_RATE_LIMIT' }, 429, origin) };
  }
  return { token, publishableKey };
}

function normalizeMessages(input) {
  if (!Array.isArray(input) || input.length < 1 || input.length > 30) {
    throw new Error('Send between 1 and 30 text messages.');
  }
  let total = 0;
  const messages = input.map((item) => {
    if (!item || !['system', 'user', 'assistant'].includes(item.role)) {
      throw new Error('This free model accepts only system, user, and assistant text messages.');
    }
    if (typeof item.content !== 'string') {
      throw new Error('This free model is text-only. Image and multimodal analysis are not supported.');
    }
    const content = item.content.trim();
    if (!content || content.length > 16000) throw new Error('Each message must contain 1–16,000 characters.');
    total += content.length;
    return { role: item.role, content };
  });
  if (total > 48000) throw new Error('This request is too large. Shorten the conversation and try again.');
  return messages;
}

function sseChunk(content) {
  return 'data: ' + JSON.stringify({
    id: 'aether-cloudflare-ai',
    object: 'chat.completion.chunk',
    choices: [{ index: 0, delta: { content }, finish_reason: null }],
  }) + '\n\n';
}

function streamAsOpenAI(upstream, origin) {
  const headers = corsHeaders(origin);
  headers.set('Content-Type', 'text/event-stream; charset=utf-8');
  headers.set('Cache-Control', 'no-cache, no-transform');
  headers.set('Connection', 'keep-alive');
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const stream = new ReadableStream({
    async start(controller) {
      const reader = upstream.getReader();
      let buffer = '';
      let ended = false;
      const emitLine = (line) => {
        const trimmed = line.trim();
        if (!trimmed) return;
        const raw = trimmed.startsWith('data:') ? trimmed.slice(5).trim() : trimmed;
        if (!raw || raw === '[DONE]') return;
        let event;
        try { event = JSON.parse(raw); } catch { return; }
        if (event.error) throw new Error(event.error.message || 'Workers AI stream failed.');
        const token = typeof event.response === 'string'
          ? event.response
          : (typeof event.choices?.[0]?.delta?.content === 'string' ? event.choices[0].delta.content : '');
        if (token) controller.enqueue(encoder.encode(sseChunk(token)));
      };
      try {
        while (!ended) {
          const part = await reader.read();
          ended = part.done;
          buffer += decoder.decode(part.value || new Uint8Array(), { stream: !ended });
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() || '';
          for (const line of lines) emitLine(line);
        }
        if (buffer.trim()) emitLine(buffer);
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
      } catch (error) {
        const message = String(error?.message || error).slice(0, 300);
        controller.enqueue(encoder.encode('data: ' + JSON.stringify({ error: { message, code: 'AI_STREAM_FAILED' } }) + '\n\n'));
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
      } finally {
        try { reader.releaseLock(); } catch { /* stream already released */ }
      }
    },
  });
  return new Response(stream, { status: 200, headers });
}

function providerError(error, origin) {
  const message = String(error?.message || error || 'Workers AI is unavailable').slice(0, 500);
  const lower = message.toLowerCase();
  const quota = lower.includes('quota') || lower.includes('neuron') || lower.includes('daily limit') || lower.includes('rate limit') || lower.includes('exceeded');
  return json({
    error: quota
      ? 'Cloudflare Workers AI free daily allocation is exhausted or rate-limited. It will not switch to a paid provider.'
      : 'Cloudflare Workers AI is temporarily unavailable. No paid fallback was called.',
    code: quota ? 'CLOUDFLARE_FREE_QUOTA_EXHAUSTED' : 'CLOUDFLARE_AI_UNAVAILABLE',
    providerMessage: message,
    provider: 'cloudflare-workers-ai',
    model: MODEL,
  }, quota ? 429 : 503, origin);
}

export default {
  async fetch(request, env = {}) {
    const origin = request.headers.get('Origin') || '';
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      if (!originAllowed(origin)) return json({ error: 'Origin not allowed.' }, 403, '');
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (url.pathname === '/health' && request.method === 'GET') {
      return json({
        ok: true,
        service: env.SERVICE_NAME || SERVICE,
        version: VERSION,
        provider: 'cloudflare-workers-ai',
        model: MODEL,
        capabilities: MODEL_CAPABILITIES,
        time: new Date().toISOString(),
      }, 200, origin);
    }

    if ((url.pathname === '/' || url.pathname === '/health') && request.method !== 'GET') {
      const response = json({ error: 'Method not allowed. Use GET.' }, 405, origin);
      response.headers.set('Allow', 'GET');
      return response;
    }

    if (url.pathname === '/' && request.method === 'GET') {
      return json({
        service: env.SERVICE_NAME || SERVICE,
        version: VERSION,
        endpoints: ['GET /', 'GET /health', 'POST /chat'],
        provider: 'cloudflare-workers-ai',
        model: MODEL,
        capabilities: MODEL_CAPABILITIES,
        note: 'Authenticated text inference. Free allocation limits apply. No paid fallback.',
      }, 200, origin);
    }

    if (url.pathname !== '/chat') return json({ error: 'Not found.' }, 404, origin);
    if (request.method !== 'POST') return json({ error: 'Method not allowed. Use POST.' }, 405, origin);
    if (!originAllowed(origin)) return json({ error: 'Origin not allowed.', code: 'ORIGIN_NOT_ALLOWED' }, 403, '');

    if (!env.AI || typeof env.AI.run !== 'function') {
      return json({ error: 'Workers AI binding is missing in this Preview.', code: 'WORKERS_AI_BINDING_MISSING' }, 503, origin);
    }

    const auth = await authenticateAndConsumeQuota(request, origin);
    if (auth.response) return auth.response;

    let body;
    try { body = await request.json(); }
    catch { return json({ error: 'Request body must be valid JSON.' }, 400, origin); }

    let messages;
    try { messages = normalizeMessages(body.messages); }
    catch (error) { return json({ error: error.message, code: 'INVALID_MESSAGES' }, 400, origin); }

    // The selected model is fixed to the verified free-tier model. Browser input
    // cannot select a paid-only model or turn on a paid provider.
    const temperature = Number.isFinite(body.temperature) ? Math.max(0, Math.min(1, body.temperature)) : 0.6;
    const options = {
      messages,
      stream: body.stream === true,
      max_tokens: 512,
      temperature,
    };

    try {
      const result = await env.AI.run(MODEL, options);
      if (body.stream === true) {
        if (result && typeof result.getReader === 'function') return streamAsOpenAI(result, origin);
        const text = typeof result?.response === 'string' ? result.response : '';
        if (!text) return json({ error: 'Workers AI returned no text.', code: 'EMPTY_MODEL_RESPONSE' }, 502, origin);
        const headers = corsHeaders(origin);
        headers.set('Content-Type', 'text/event-stream; charset=utf-8');
        headers.set('Cache-Control', 'no-cache, no-transform');
        return new Response('data: ' + JSON.stringify({ choices: [{ delta: { content: text }, index: 0, finish_reason: null }] }) + '\n\ndata: [DONE]\n\n', { status: 200, headers });
      }
      const content = typeof result?.response === 'string' ? result.response : '';
      if (!content.trim()) return json({ error: 'Workers AI returned no text.', code: 'EMPTY_MODEL_RESPONSE' }, 502, origin);
      return json({
        id: 'aether-cloudflare-ai',
        object: 'chat.completion',
        model: MODEL,
        choices: [{ index: 0, message: { role: 'assistant', content }, finish_reason: 'stop' }],
        provider: 'cloudflare-workers-ai',
        providerCapabilities: MODEL_CAPABILITIES,
        usage: result?.usage || null,
      }, 200, origin);
    } catch (error) {
      return providerError(error, origin);
    }
  },
};
