/**
 * AETHER AI chat transport.
 * Real model requests go only through the authenticated Supabase Edge Function.
 * The provider key is never read by or bundled into this browser module.
 */
import { supabase, supabaseConfigured, SUPABASE_URL, SUPABASE_PUBLIC_KEY } from './supabase.js';
import { streamCloudflareAi, callCloudflareAiAgent } from './cloudflareAi.js';

const env = import.meta.env || {};
const AI_PROVIDER = env.VITE_AI_PROVIDER || 'cloudflare-workers-ai';
const PAID_OPENROUTER_OPT_IN = env.VITE_ALLOW_PAID_OPENROUTER === 'true';

export const localDemoProvider = {
  id: 'local-demo',
  name: 'Local Demo (no backend)',
  isConfigured: () => true,
  async *streamChat({ messages, signal }) {
    const last = messages?.[messages.length - 1]?.content ?? '';
    const text = `[Local demo — sign in and configure the secure AI backend for real answers.]\n\nYou said: “${last}”.`;
    for (const word of text.split(/(\s+)/)) {
      if (signal?.aborted) return;
      yield word;
      await new Promise((resolve) => setTimeout(resolve, 12));
    }
  },
};

export function getProvider() {
  // Free Cloudflare inference is the default. Never silently route to paid OpenRouter.
  if (AI_PROVIDER === 'cloudflare-workers-ai') {
    if (!env.VITE_CLOUDFLARE_AI_URL) {
      throw new Error('Cloudflare Workers AI Preview URL is not configured. Set VITE_CLOUDFLARE_AI_URL in Pages Preview settings. Paid fallback is disabled.');
    }
    return { id: 'cloudflare-workers-ai', name: 'Cloudflare Workers AI (free daily allocation)' };
  }
  if (AI_PROVIDER === 'supabase-edge') {
    if (!PAID_OPENROUTER_OPT_IN) {
      throw new Error('OpenRouter may incur paid charges. Set VITE_ALLOW_PAID_OPENROUTER=true and explicitly choose VITE_AI_PROVIDER=supabase-edge to enable it.');
    }
    if (!supabaseConfigured()) throw new Error('Supabase is not configured. Real AI is unavailable.');
    return { id: 'supabase-edge', name: 'OpenRouter (explicit paid opt-in)' };
  }
  if (AI_PROVIDER === 'local-demo') return { id: 'local-demo', name: 'Local Demo (not real AI)' };
  throw new Error('Unsupported AI provider. Cloudflare Workers AI is the default; paid provider fallback is disabled.');
}

async function streamFromEdge({ messages, model, webSearch = false, temperature, signal, onToken }) {
  if (!supabase) throw new Error('Supabase is not configured. Add the public project URL and publishable key.');
  const { data, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw new Error(sessionError.message);
  const token = data.session?.access_token;
  if (!token) throw new Error('Sign in to AETHER AI before sending a message.');

  const response = await fetch(`${SUPABASE_URL}/functions/v1/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_PUBLIC_KEY,
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ messages, model, webSearch: webSearch === true, ...(typeof temperature === 'number' ? { temperature } : {}) }),
    signal,
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const message = body?.error || `AI request failed (HTTP ${response.status})`;
    const details = [];
    if (Number.isFinite(Number(body?.providerStatus))) {
      const providerStatus = Number(body.providerStatus);
      details.push(`provider HTTP ${providerStatus}`);
      if (providerStatus === 402) details.push('provider credits/billing may be exhausted');
    }
    if (typeof body?.model === 'string' && body.model) details.push(`model ${body.model}`);
    if (details.length) throw new Error(`${message} (${details.join('; ')})`);
    throw new Error(message);
  }
  if (!response.body) throw new Error('AI provider returned no response stream.');

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let full = '';
  let done = false;
  const processLine = (line) => {
    if (!line.startsWith('data:')) return;
    const raw = line.slice(5).trim();
    if (!raw || raw === '[DONE]') return;
    let event;
    try { event = JSON.parse(raw); } catch { return; }
    if (event.error) throw new Error(event.error.message || 'AI provider stream failed.');
    const tokenText = event.choices?.[0]?.delta?.content;
    if (typeof tokenText === 'string' && tokenText) {
      full += tokenText;
      onToken?.(tokenText, full);
    }
  };

  while (!done) {
    if (signal?.aborted) {
      await reader.cancel();
      break;
    }
    const part = await reader.read();
    done = part.done;
    buffer += decoder.decode(part.value || new Uint8Array(), { stream: !done });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() || '';
    for (const line of lines) processLine(line);
  }
  // Some providers close the stream without a final newline. Process the last
  // buffered SSE event instead of silently dropping its final token.
  if (buffer.trim()) processLine(buffer);
  return full;
}

export async function streamChat({ messages, model, webSearch = false, temperature, provider = null, onToken, signal }) {
  const selected = provider || getProvider();
  if (selected?.id === 'local-demo') {
    let full = '';
    for await (const chunk of localDemoProvider.streamChat({ messages, model, signal })) {
      if (signal?.aborted) break;
      full += chunk;
      onToken?.(chunk, full);
    }
    return full;
  }
  if (selected?.id === 'cloudflare-workers-ai') {
    return streamCloudflareAi({ messages, model, webSearch, temperature, signal, onToken });
  }
  if (selected?.id === 'supabase-edge') {
    if (!PAID_OPENROUTER_OPT_IN) throw new Error('Paid OpenRouter provider is disabled; no automatic paid fallback.');
    if (!supabaseConfigured()) throw new Error('Supabase is not configured. Real AI is unavailable.');
    return streamFromEdge({ messages, model, webSearch, temperature, signal, onToken });
  }
  throw new Error('Unsupported AI provider. No fallback was attempted.');
}


// Real OpenAI-compatible tool-calling through the same authenticated, quota-
// protected Supabase Edge Function. No provider key in the browser; no mock.
export async function agentChat({ messages, model, tools = [], toolChoice = 'auto', webSearch = false, temperature, signal, provider = null }) {
  const selected = provider || getProvider();
  if (selected?.id === 'cloudflare-workers-ai') {
    return callCloudflareAiAgent({ messages, model, webSearch, temperature, signal });
  }
  if (selected?.id !== 'supabase-edge') throw new Error('Unsupported agent provider. No fallback was attempted.');
  if (!PAID_OPENROUTER_OPT_IN) throw new Error('Paid OpenRouter provider is disabled; no automatic paid fallback.');
  if (!supabaseConfigured()) throw new Error('Supabase is not configured. Real AI is unavailable.');
  if (!supabase) throw new Error('Supabase is not configured. Real AI is unavailable.');
  const { data, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw new Error(sessionError.message);
  const token = data.session?.access_token;
  if (!token) throw new Error('Sign in to AETHER AI before sending a message.');

  const response = await fetch(`${SUPABASE_URL}/functions/v1/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SUPABASE_PUBLIC_KEY, Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      messages,
      model,
      agentMode: true,
      tools,
      tool_choice: toolChoice,
      webSearch: webSearch === true,
      ...(typeof temperature === 'number' ? { temperature } : {}),
    }),
    signal,
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const message = body?.error || `AI request failed (HTTP ${response.status})`;
    const providerStatus = Number.isFinite(Number(body?.providerStatus)) ? `provider HTTP ${Number(body.providerStatus)}` : null;
    const modelName = typeof body?.model === 'string' && body.model ? `model ${body.model}` : null;
    throw new Error([message, providerStatus, modelName].filter(Boolean).join('; '));
  }
  return response.json();
}
