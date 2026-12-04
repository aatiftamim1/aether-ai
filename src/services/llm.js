/**
 * AETHER AI chat transport.
 * Real model requests go only through the authenticated Supabase Edge Function.
 * The provider key is never read by or bundled into this browser module.
 */
import { supabase, supabaseConfigured, SUPABASE_URL, SUPABASE_PUBLIC_KEY } from './supabase.js';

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
  // secure edge when configured; NOT silently local demo for "real answers".
  if (supabaseConfigured()) return { id: 'supabase-edge', name: 'AETHER Secure AI' };
  throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL + VITE_SUPABASE_PUBLISHABLE_KEY. Real AI is unavailable.');
}

async function streamFromCloudflareAI({ messages, temperature, signal, onToken }) {
  if (!Array.isArray(messages) || messages.some((message) => typeof message?.content !== 'string')) {
    throw new Error('Cloudflare Workers AI free mode accepts text messages only; image and file attachments require OpenCode or NaraRouter.');
  }
  const endpoint = String(import.meta.env.VITE_CLOUDFLARE_AI_URL || '').trim().replace(/\/+$/, '');
  if (!endpoint) throw new Error('Cloudflare Workers AI is not configured. Set VITE_CLOUDFLARE_AI_URL to the authenticated preview Worker URL.');
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw new Error(sessionError.message);
  const token = data.session?.access_token;
  if (!token) throw new Error('Sign in to AETHER AI before using Cloudflare Workers AI.');
  const response = await fetch(endpoint + '/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SUPABASE_PUBLIC_KEY, Authorization: 'Bearer ' + token },
    body: JSON.stringify({ messages, stream: true, ...(typeof temperature === 'number' ? { temperature } : {}) }),
    signal,
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body?.error || body?.message || ('Cloudflare Workers AI request failed (HTTP ' + response.status + ').'));
  }
  if (!response.body) throw new Error('Cloudflare Workers AI returned no response stream.');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let full = '';
  let done = false;
  const processLine = (line) => {
    if (!line.startsWith('data:')) return;
    const payload = line.slice(5).trim();
    if (!payload || payload === '[DONE]') return;
    let event;
    try { event = JSON.parse(payload); } catch { return; }
    if (event.error) throw new Error(event.error.message || 'Cloudflare Workers AI stream failed.');
    const tokenText = event.choices?.[0]?.delta?.content;
    if (typeof tokenText === 'string' && tokenText) {
      full += tokenText;
      onToken?.(tokenText, full);
    }
  };
  while (!done) {
    if (signal?.aborted) { await reader.cancel(); break; }
    const part = await reader.read();
    done = part.done;
    buffer += decoder.decode(part.value || new Uint8Array(), { stream: !done });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() || '';
    for (const line of lines) processLine(line);
  }
  if (buffer.trim()) processLine(buffer);
  if (!full && !signal?.aborted) throw new Error('Cloudflare Workers AI returned an empty response.');
  return full;
}

async function streamFromEdge({ messages, model, webSearch = false, temperature, signal, onToken, selectedProvider = 'opencode' }) {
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
    body: JSON.stringify({ messages, model, webSearch: webSearch === true, provider: selectedProvider, ...(typeof temperature === 'number' ? { temperature } : {}) }),
    signal,
  });

  if (!response.ok) {
    const rawBody = (await response.text().catch(() => '')).replace(/^\uFEFF/, '');
    let body = {};
    if (rawBody) {
      try { body = JSON.parse(rawBody); } catch {
        if (looksLikeSSEBody(rawBody) || /^\s*data:/m.test(rawBody)) {
          try { body = parseAgentSSE(rawBody) || {}; } catch (sseErr) {
            body = { error: sseErr?.message || 'AI provider returned an invalid response.' };
          }
        }
      }
    }
    const message = body?.error?.message || body?.error || `AI request failed (HTTP ${response.status})`;
    const details = [];
    if (Number.isFinite(Number(body?.providerStatus))) {
      const providerStatus = Number(body.providerStatus);
      details.push(`provider HTTP ${providerStatus}`);
      if (providerStatus === 402) details.push('provider credits/billing may be exhausted');
    }
    if (typeof body?.model === 'string' && body.model) details.push(`model ${body.model}`);
    if (details.length) throw new Error(`${message} (${details.join('; ')})`);
    throw new Error(String(message || 'AI request failed.'));
  }
  if (!response.body) throw new Error('AI provider returned no response stream.');

  const contentType = response.headers.get('content-type') || '';
  // Some gateways mislabel SSE as JSON/text or return a complete JSON completion.
  // Handle those safely instead of silently returning an empty response.
  if (contentType.includes('application/json') && !contentType.includes('text/event-stream')) {
    const body = (await response.text()).replace(/^\uFEFF/, '');
    if (looksLikeSSEBody(body)) {
      const parsed = parseAgentSSE(body);
      const content = parsed?.choices?.[0]?.message?.content;
      if (typeof content === 'string' && content) {
        onToken?.(content, content);
        return content;
      }
    }
    let parsed;
    try { parsed = JSON.parse(body); } catch {
      if (/^\s*data:/m.test(body)) {
        const sse = parseAgentSSE(body);
        const content = sse?.choices?.[0]?.message?.content;
        if (typeof content === 'string' && content) {
          onToken?.(content, content);
          return content;
        }
      }
      throw new Error('AI provider returned an invalid response. Please retry or check provider status.');
    }
    if (parsed?.error) throw new Error(parsed.error?.message || parsed.error || 'AI provider request failed.');
    const content = parsed?.choices?.[0]?.message?.content ?? parsed?.choices?.[0]?.delta?.content;
    if (typeof content === 'string' && content) {
      onToken?.(content, content);
      return content;
    }
    throw new Error('AI provider returned an unexpected response format. Please retry.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let full = '';
  let raw = '';
  let sawDataLine = false;
  let done = false;
  const processLine = (line) => {
    if (!line.startsWith('data:')) return;
    sawDataLine = true;
    const payload = line.slice(5).trim();
    if (!payload || payload === '[DONE]' || payload === '[DONE]\\n') return;
    let event;
    try { event = JSON.parse(payload); } catch { return; }
    if (event.error) throw new Error(event.error.message || event.error || 'AI provider stream failed.');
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
    const chunk = decoder.decode(part.value || new Uint8Array(), { stream: !done });
    raw += chunk;
    buffer += chunk;
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() || '';
    for (const line of lines) processLine(line);
  }
  // Some providers close the stream without a final newline. Process the last
  // buffered SSE event instead of silently dropping its final token.
  if (buffer.trim()) processLine(buffer);

  if (full) return full;
  if (signal?.aborted) return full;

  const normalized = raw.replace(/^\uFEFF/, '').trim();
  if (!normalized) throw new Error('AI provider returned an empty response. Please retry.');

  if (looksLikeSSEBody(normalized) || /^\s*data:/m.test(normalized)) {
    const parsed = parseAgentSSE(normalized);
    const content = parsed?.choices?.[0]?.message?.content ?? parsed?.choices?.[0]?.delta?.content;
    if (typeof content === 'string') {
      if (content) onToken?.(content, content);
      return content;
    }
    if (content == null) return '';
    throw new Error('AI provider returned an unexpected stream response. Please retry.');
  }

  try {
    const parsed = JSON.parse(normalized);
    if (parsed?.error) throw new Error(parsed.error?.message || parsed.error || 'AI provider request failed.');
    const content = parsed?.choices?.[0]?.message?.content ?? parsed?.choices?.[0]?.delta?.content ?? parsed?.content;
    if (typeof content === 'string' && content) {
      onToken?.(content, content);
      return content;
    }
  } catch (error) {
    if (error?.message && !/Unexpected token|JSON/i.test(error.message)) throw error;
  }

  if (sawDataLine) {
    throw new Error('AI provider returned a malformed stream response. Please retry or check provider status.');
  }
  throw new Error('AI provider returned an unexpected response format. Please retry.');
}

export async function streamChat({ messages, model, webSearch = false, temperature, provider = getProvider(), selectedProvider = 'opencode', onToken, signal }) {
  // NOT silently falling back to local demo / fake echo for "real answers".
  // If explicitly chosen local demo, it's clearly labeled; it is NOT real AI.
  if (provider?.id === 'local-demo') {
    let full = '';
    for await (const chunk of localDemoProvider.streamChat({ messages, model, signal })) {
      if (signal?.aborted) break;
      full += chunk;
      onToken?.(chunk, full);
    }
    return full;
  }
  // Real answers require secure backend + signed-in user; no silent demo.
  if (!supabaseConfigured()) throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL + VITE_SUPABASE_PUBLISHABLE_KEY. Real AI is unavailable.');
  if (selectedProvider === 'cloudflare-workers-ai') {
    if (webSearch) throw new Error('Cloudflare Workers AI free mode does not include web search. Switch to OpenCode or NaraRouter.');
    return streamFromCloudflareAI({ messages, temperature, signal, onToken });
  }
  if (!['opencode', 'nara-router'].includes(selectedProvider)) throw new Error('Unsupported AI provider selection.');
  return streamFromEdge({ messages, model, webSearch, temperature, signal, onToken, selectedProvider });
}


// Real OpenAI-compatible tool-calling through the same authenticated, quota-
// protected Supabase Edge Function. No provider key in the browser; no mock.
// OpenAI-compatible agent responses are normally JSON, but some deployed gateways
// return SSE frames. Normalize both formats into the completion shape runAgent uses.
function looksLikeSSEBody(body) {
  const normalized = String(body || '').replace(/^\uFEFF/, '');
  return /^\s*(data:|event:|id:|retry:)/m.test(normalized) && (/"choices"|"delta"|"message"|"error"|"id"\s*:/.test(normalized) || /^\s*data:\s*\[DONE\]/m.test(normalized));
}

function parseAgentSSE(text) {
  const toolCalls = new Map();
  let directCompletion = null;
  let content = '';
  let finishReason = null;
  let responseId;
  let responseModel;
  let usage;
  const processData = (raw) => {
    const data = String(raw || '').trim();
    if (!data || data === '[DONE]' || data === '[DONE]\\n') return;
    let event;
    try { event = JSON.parse(data); }
    catch { throw new Error('AI agent returned malformed SSE data. Please retry.'); }
    if (event.error) {
      const message = typeof event.error === 'string' ? event.error : event.error.message;
      throw new Error(message || 'AI agent stream failed.');
    }
    responseId = responseId || event.id;
    responseModel = responseModel || event.model;
    if (event.usage) usage = event.usage;
    const choice = event.choices?.[0];
    if (choice?.message) {
      directCompletion = event;
      return;
    }
    const delta = choice?.delta;
    if (typeof delta?.content === 'string') content += delta.content;
    for (const [position, item] of (delta?.tool_calls || []).entries()) {
      const index = Number.isInteger(item.index) ? item.index : position;
      const current = toolCalls.get(index) || { id: null, type: 'function', function: { name: '', arguments: '' } };
      if (item.id) current.id = item.id;
      if (item.type) current.type = item.type;
      if (item.function?.name) current.function.name += item.function.name;
      if (typeof item.function?.arguments === 'string') current.function.arguments += item.function.arguments;
      toolCalls.set(index, current);
    }
    if (choice?.finish_reason) finishReason = choice.finish_reason;
  };
  const normalized = String(text || '').replace(/^\uFEFF/, '');
  const lines = normalized.split(/\r?\n/);
  let dataLines = [];
  const flush = () => {
    if (dataLines.length) processData(dataLines.join('\n'));
    dataLines = [];
  };
  for (const line of lines) {
    if (!line) { flush(); continue; }
    if (line.startsWith('data:')) dataLines.push(line.slice(5).trimStart());
  }
  flush();
  if (directCompletion) return directCompletion;
  const message = {
    role: 'assistant',
    content: content || null,
    ...(toolCalls.size ? { tool_calls: [...toolCalls.entries()].sort((a, b) => a[0] - b[0]).map((entry) => entry[1]) } : {}),
  };
  return {
    ...(responseId ? { id: responseId } : {}),
    ...(responseModel ? { model: responseModel } : {}),
    choices: [{ index: 0, message, finish_reason: finishReason }],
    ...(usage ? { usage } : {}),
  };
}

async function readAgentCompletion(response) {
  const contentType = response.headers.get('content-type') || '';
  const body = (await response.text()).replace(/^\uFEFF/, '');
  if (contentType.includes('text/event-stream') || looksLikeSSEBody(body)) {
    return parseAgentSSE(body);
  }
  try { return JSON.parse(body); }
  catch {
    // Some gateways mislabel SSE as JSON/text or return malformed mixed payloads.
    // Never surface the raw JSON.parse "Unexpected token ... data:" to users.
    if (/^\s*data:/m.test(body)) return parseAgentSSE(body);
    throw new Error('AI agent returned an invalid response. Please retry or check provider status.');
  }
}

export async function agentChat({ messages, model, tools = [], toolChoice = 'auto', webSearch = false, temperature, signal, selectedProvider = 'opencode' }) {
  if (!supabaseConfigured()) throw new Error('Supabase is not configured. Real AI is unavailable.');
  if (!supabase) throw new Error('Supabase is not configured. Real AI is unavailable.');
  if (selectedProvider === 'cloudflare-workers-ai') throw new Error('Cloudflare Workers AI free mode is text-only and does not support agent tool-calling. Switch to OpenCode or NaraRouter for Agent mode.');
  if (!['opencode', 'nara-router'].includes(selectedProvider)) throw new Error('Unsupported AI provider selection.');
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
      provider: selectedProvider,
      ...(typeof temperature === 'number' ? { temperature } : {}),
    }),
    signal,
  });
  if (!response.ok) {
    const rawBody = (await response.text().catch(() => '')).replace(/^\uFEFF/, '');
    let body = {};
    if (rawBody) {
      try { body = JSON.parse(rawBody); } catch {
        if (looksLikeSSEBody(rawBody) || /^\s*data:/m.test(rawBody)) {
          try { body = parseAgentSSE(rawBody) || {}; } catch (sseErr) {
            body = { error: sseErr?.message || 'AI provider returned an invalid response.' };
          }
        }
      }
    }
    const message = body?.error?.message || body?.error || `AI request failed (HTTP ${response.status})`;
    const providerStatus = Number.isFinite(Number(body?.providerStatus)) ? `provider HTTP ${Number(body.providerStatus)}` : null;
    const modelName = typeof body?.model === 'string' && body.model ? `model ${body.model}` : null;
    throw new Error([String(message || 'AI request failed.'), providerStatus, modelName].filter(Boolean).join('; '));
  }
  return readAgentCompletion(response);
}
