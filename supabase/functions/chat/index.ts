// AETHER AI — authenticated, server-side AI chat proxy.
// User JWT is verified before any provider request. Database quota checks run
// through the caller's RLS-scoped client. Provider credentials never reach the browser.

import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function getBearerToken(header: string | null) {
  const match = header?.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || null;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const token = getBearerToken(req.headers.get('Authorization'));
  if (!token) return json({ error: 'Authentication required' }, 401);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  if (!supabaseUrl) return json({ error: 'Backend is not configured' }, 503);

  // Never trust a caller-supplied apikey for the server-side Supabase client.
  // Use the function's own publishable/anon key; user identity comes from the JWT.
  const supabaseApiKey =
    Deno.env.get('SUPABASE_ANON_KEY') ||
    Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ||
    Deno.env.get('SUPABASE_PUBLISHABLE_DEFAULT_KEY') ||
    '';
  if (!supabaseApiKey) return json({ error: 'Backend is not configured' }, 503);

  // This client carries the caller's JWT. All database operations remain under RLS.
  const supabase = createClient(supabaseUrl, supabaseApiKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });

  const { data: authData, error: authError } = await supabase.auth.getUser(token);
  if (authError || !authData.user) return json({ error: 'Invalid or expired session' }, 401);

  const length = Number(req.headers.get('content-length') || 0);
  if (length > 1_250_000) return json({ error: 'Request is too large' }, 413);

  let payload: { messages?: unknown; model?: unknown; webSearch?: unknown; temperature?: unknown };
  try {
    const rawBody = await req.text();
    if (rawBody.length > 1_250_000) return json({ error: 'Request is too large' }, 413);
    payload = JSON.parse(rawBody);
  } catch {
    return json({ error: 'Request body must be valid JSON' }, 400);
  }

  if (payload.webSearch !== undefined && typeof payload.webSearch !== 'boolean') {
    return json({ error: 'webSearch must be a boolean' }, 400);
  }
  const webSearch = payload.webSearch === true;

  let temperature: number | undefined;
  if (payload.temperature !== undefined) {
    if (typeof payload.temperature !== 'number' || !Number.isFinite(payload.temperature)) {
      return json({ error: 'temperature must be a finite number' }, 400);
    }
    if (payload.temperature < 0 || payload.temperature > 2) {
      return json({ error: 'temperature must be between 0 and 2' }, 400);
    }
    temperature = payload.temperature;
  }

  if (!Array.isArray(payload.messages) || payload.messages.length < 1 || payload.messages.length > 32) {
    return json({ error: 'Provide between 1 and 32 chat messages' }, 400);
  }

  const messages: Array<{ role: 'user' | 'assistant'; content: string | Array<{ type: string; text?: string; image_url?: { url: string } }> }> = [];
  let totalChars = 0;
  let imageCount = 0;
  for (const item of payload.messages) {
    if (!item || typeof item !== 'object') return json({ error: 'Invalid message format' }, 400);
    const role = (item as Record<string, unknown>).role;
    const content = (item as Record<string, unknown>).content;
    if (role !== 'user' && role !== 'assistant') {
      return json({ error: 'Only user and assistant messages are accepted' }, 400);
    }

    let cleanContent: string | Array<{ type: string; text?: string; image_url?: { url: string } }>;
    if (typeof content === 'string') {
      const clean = content.trim();
      if (!clean || clean.length > 20_000) return json({ error: 'Message content is empty or too long' }, 400);
      totalChars += clean.length;
      if (totalChars > 80_000) return json({ error: 'Conversation context is too large' }, 413);
      cleanContent = clean;
    } else if (Array.isArray(content)) {
      const parts: Array<{ type: string; text?: string; image_url?: { url: string } }> = [];
      for (const p of content) {
        if (!p || typeof p !== 'object') return json({ error: 'Invalid content part' }, 400);
        const pt = (p as any).type;
        if (pt === 'text' && typeof (p as any).text === 'string') {
          const t = String((p as any).text).trim();
          if (!t || t.length > 20_000) return json({ error: 'Message content is empty or too long' }, 400);
          totalChars += t.length;
          if (totalChars > 80_000) return json({ error: 'Conversation context is too large' }, 413);
          parts.push({ type: 'text', text: t });
        } else if (pt === 'image_url' && (p as any).image_url && typeof (p as any).image_url.url === 'string') {
          const imageUrl = String((p as any).image_url.url);
          // Accept only compact inline image previews. Remote URLs are intentionally
          // rejected so the provider cannot be asked to fetch arbitrary user URLs.
          if (!/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]*={0,2}$/.test(imageUrl)) {
            return json({ error: 'Image content must be an inline base64 image preview' }, 400);
          }
          if (imageUrl.length > 350_000) return json({ error: 'Image preview is too large; attach a smaller image' }, 413);
          imageCount += 1;
          if (imageCount > 3) return json({ error: 'Attach no more than 3 images per AI request' }, 413);
          parts.push({ type: 'image_url', image_url: { url: imageUrl } });
        } else {
          return json({ error: 'Unsupported content part' }, 400);
        }
      }
      if (parts.length === 0) return json({ error: 'Message content is empty' }, 400);
      cleanContent = parts;
    } else {
      return json({ error: 'Message content must be text or content parts' }, 400);
    }

    messages.push({ role, content: cleanContent });
  }

  const providerKey = Deno.env.get('LLM_API_KEY');
  if (!providerKey) return json({ error: 'AI provider is not configured. Add LLM_API_KEY to Supabase Edge Function secrets.' }, 503);

  const providerUrl = Deno.env.get('LLM_API_URL') || 'https://openrouter.ai/api/v1/chat/completions'; // OpenRouter; HTTPS-validated; key server-only
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(providerUrl);
  } catch {
    return json({ error: 'LLM_API_URL must be a valid HTTPS URL' }, 500);
  }
  if (parsedUrl.protocol !== 'https:' && !(parsedUrl.protocol === 'http:' && (parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1'))) {
    return json({ error: 'LLM_API_URL must use HTTPS (or http localhost in local development)' }, 500);
  }

  // Validate the model tier BEFORE consuming quota; never bill a request that
  // would be rejected as unsupported.
  const validTiers = ['Aether Pro', 'Aether Core', 'Aether Light', 'Aether Vision'];
  const modelTier = typeof payload.model === 'string' ? payload.model : 'Aether Core';
  if (!validTiers.includes(modelTier)) return json({ error: 'Unsupported model tier' }, 400);
  const modelEnv = modelTier === 'Aether Pro' ? 'LLM_MODEL_PRO'
    : modelTier === 'Aether Light' ? 'LLM_MODEL_LIGHT'
    : modelTier === 'Aether Vision' ? 'LLM_MODEL_VISION'
    : 'LLM_MODEL_CORE';
  const model = Deno.env.get(modelEnv) || Deno.env.get('LLM_MODEL') || 'openai/gpt-4o-mini'; // OpenRouter id; configured tiers preserved; not claiming free/verified

  const { data: allowed, error: quotaError } = await supabase.rpc('consume_chat_quota');
  if (quotaError) {
    console.error('Chat quota check failed:', quotaError.message);
    return json({ error: 'Chat service is not ready. Apply the reviewed database migration first.' }, 503);
  }
  if (allowed !== true) return json({ error: 'Rate limit reached. Please wait a minute and try again.' }, 429);

  let upstream: Response;
  try {
    upstream = await fetch(providerUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${providerKey}`,
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify({
        model,
        messages,
        stream: true,
        stream_options: { include_usage: true },
        ...(temperature !== undefined ? { temperature } : {}),
        ...(webSearch ? { plugins: [{ id: 'web', max_results: 5 }] } : {}),
      }),
      signal: AbortSignal.timeout(90_000),
    });
  } catch (error) {
    console.error('AI provider request failed:', error instanceof Error ? error.message : 'unknown error');
    return json({ error: 'AI provider is temporarily unavailable' }, 502);
  }

  if (!upstream.ok) {
    // Do not forward provider response bodies: they can contain sensitive diagnostics.
    console.error('AI provider returned HTTP', upstream.status, 'model', model);
    return json({ error: 'AI provider rejected the request', providerStatus: upstream.status, model }, 502);
  }
  if (!upstream.body) return json({ error: 'AI provider returned an empty stream' }, 502);

  return new Response(upstream.body, {
    status: 200,
    headers: {
      ...corsHeaders,
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    },
  });
});
