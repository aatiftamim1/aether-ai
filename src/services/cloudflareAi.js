// Client adapter for the authenticated Cloudflare Workers AI Preview.
// No provider secret is shipped to the browser. The Supabase publishable key
// and signed user access token are public/client credentials by design.
import { supabase, supabaseConfigured, SUPABASE_PUBLIC_KEY } from './supabase.js';

const env = import.meta.env || {};
export const CLOUDFLARE_AI_MODEL = '@cf/meta/llama-3.1-8b-instruct-fp8-fast';
export const CLOUDFLARE_AI_URL = String(env.VITE_CLOUDFLARE_AI_URL || '').trim().replace(/\/+$/, '');
export const CLOUDFLARE_AI_CONFIGURED = Boolean(CLOUDFLARE_AI_URL);

export function getCloudflareAiEndpoint() {
  if (!CLOUDFLARE_AI_CONFIGURED) {
    throw new Error('Cloudflare Workers AI Preview URL is not configured. Set VITE_CLOUDFLARE_AI_URL in the Pages Preview environment. Paid fallback is disabled.');
  }
  let url;
  try { url = new URL(CLOUDFLARE_AI_URL); } catch { throw new Error('VITE_CLOUDFLARE_AI_URL must be a valid HTTPS URL.'); }
  if (url.protocol !== 'https:') throw new Error('Cloudflare Workers AI endpoint must use HTTPS.');
  return url.toString().replace(/\/$/, '');
}

async function authHeaders() {
  if (!supabase || !supabaseConfigured()) throw new Error('Supabase is not configured. Real AI is unavailable.');
  const { data, error } = await supabase.auth.getSession();
  if (error) throw new Error(error.message);
  const token = data.session?.access_token;
  if (!token) throw new Error('Sign in to AETHER AI before sending a message.');
  return {
    'Content-Type': 'application/json',
    apikey: SUPABASE_PUBLIC_KEY,
    Authorization: 'Bearer ' + token,
  };
}

async function parseError(response) {
  const body = await response.json().catch(() => ({}));
  const message = body?.error || `Cloudflare AI request failed (HTTP ${response.status})`;
  const code = body?.code ? `[${body.code}]` : '';
  const detail = body?.providerMessage ? ` — ${body.providerMessage}` : '';
  throw new Error(`${message} ${code}${detail}`.trim());
}

export async function streamCloudflareAi({ messages, model, webSearch = false, temperature, signal, onToken }) {
  if (webSearch) throw new Error('Web search is not supported by the current free Cloudflare model. No paid search provider was called.');
  const headers = await authHeaders();
  const response = await fetch(getCloudflareAiEndpoint() + '/chat', {
    method: 'POST',
    headers,
    body: JSON.stringify({ messages, model: CLOUDFLARE_AI_MODEL, stream: true, temperature }),
    signal,
  });
  if (!response.ok) await parseError(response);
  if (!response.body) throw new Error('Cloudflare AI returned no response stream.');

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
    if (event.error) throw new Error(event.error.message || 'Cloudflare AI stream failed.');
    const text = event.choices?.[0]?.delta?.content;
    if (typeof text === 'string' && text) {
      full += text;
      onToken?.(text, full);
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
  return full;
}

export async function callCloudflareAiAgent({ messages, model, webSearch = false, temperature, signal }) {
  if (webSearch) throw new Error('Web search is not supported by the current free Cloudflare model. No paid search provider was called');
  const headers = await authHeaders();
  const response = await fetch(getCloudflareAiEndpoint() + '/chat', {
    method: 'POST',
    headers,
    body: JSON.stringify({ messages, model: CLOUDFLARE_AI_MODEL, stream: false, agentMode: true, temperature }),
    signal,
  });
  if (!response.ok) await parseError(response);
  return response.json();
}
