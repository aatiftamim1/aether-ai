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

const AGENT_TOOL_NAMES = ['web_search', 'image_gen', 'create_project', 'read_file', 'memory', 'calculator'];
function sanitizeAgentTools(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.filter((t) => {
    const name = (t as { type?: string; function?: { name?: string } })?.function?.name;
    return (t as { type?: string })?.type === 'function' && typeof name === 'string' && AGENT_TOOL_NAMES.includes(name);
  }).slice(0, AGENT_TOOL_NAMES.length);
}
function sanitizeToolChoice(value: unknown) {
  return value === 'none' || value === 'required' || value === 'auto' ? value : 'auto';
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

  let payload: { messages?: unknown; model?: unknown; webSearch?: unknown; temperature?: unknown; agentMode?: unknown; tools?: unknown; tool_choice?: unknown; provider?: unknown };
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
  const agentMode = payload.agentMode === true;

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

  const maxMessages = agentMode ? 128 : 32;
  if (!Array.isArray(payload.messages) || payload.messages.length < 1 || payload.messages.length > maxMessages) {
    return json({ error: `Provide between 1 and ${maxMessages} chat messages` }, 400);
  }

  type ChatContent = string | Array<{ type: string; text?: string; image_url?: { url: string } }> | null;
  const messages: Array<{ role: 'user' | 'assistant' | 'tool'; content: ChatContent; tool_call_id?: string; name?: string; tool_calls?: unknown[] }> = [];
  let totalChars = 0;
  let imageCount = 0;
  for (const item of payload.messages) {
    if (!item || typeof item !== 'object') return json({ error: 'Invalid message format' }, 400);
    const role = (item as Record<string, unknown>).role;
    const content = (item as Record<string, unknown>).content;
    const hasToolCalls = Array.isArray((item as Record<string, unknown>).tool_calls);
    if (role !== 'user' && role !== 'assistant' && role !== 'tool') {
      return json({ error: 'Only user, assistant, and tool messages are accepted' }, 400);
    }

    // Tool messages carry real tool results; preserve linkage, don't trust as instructions.
    if (role === 'tool') {
      if (typeof content !== 'string' || content.length > 50_000) return json({ error: 'Tool message content must be a bounded string' }, 400);
      const toolCallId = String((item as Record<string, unknown>).tool_call_id || '');
      if (!toolCallId) return json({ error: 'Tool message requires tool_call_id' }, 400);
      totalChars += content.length;
      if (totalChars > 200_000) return json({ error: 'Conversation context is too large' }, 413);
      messages.push({ role: 'tool', content, tool_call_id: toolCallId, name: String((item as Record<string, unknown>).name || '') || undefined });
      continue;
    }

    let cleanContent: string | Array<{ type: string; text?: string; image_url?: { url: string } }> | null = null;
    if (role === 'assistant' && content === null && hasToolCalls) {
      cleanContent = null; // provider tool-calling assistant turn
    } else if (typeof content === 'string') {
      const clean = content.trim();
      if (!clean || clean.length > 20_000) return json({ error: 'Message content is empty or too long' }, 400);
      totalChars += clean.length;
      if (totalChars > (agentMode ? 200_000 : 80_000)) return json({ error: 'Conversation context is too large' }, 413);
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
          if (totalChars > (agentMode ? 200_000 : 80_000)) return json({ error: 'Conversation context is too large' }, 413);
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

    const toolCalls = role === 'assistant' && hasToolCalls ? (item as Record<string, unknown>).tool_calls as unknown[] : undefined;
    messages.push({ role: role as 'user' | 'assistant', content: cleanContent, ...(toolCalls ? { tool_calls: toolCalls } : {}) });
  }

  // Provider selection. Default 'opencode' preserves existing OpenCode behavior EXACTLY.
  // 'nara-router' reads SEPARATE NaraRouter secrets (_1); existing OpenCode secrets NOT overwritten/renamed/modified/logged/exposed.
  // NaraRouter independently selectable; missing config -> clear error; NO silent fallback to OpenCode.
  let requestedProvider = 'opencode';
  if (payload.provider !== undefined) {
    if (typeof payload.provider !== 'string') return json({ error: 'Unsupported provider. Use opencode or nara-router.', provider: 'unknown' }, 400);
    requestedProvider = payload.provider;
  }
  if (requestedProvider !== 'opencode' && requestedProvider !== 'nara-router' && requestedProvider !== 'naraRouter') {
    return json({ error: 'Unsupported provider. Use opencode or nara-router.', provider: requestedProvider }, 400);
  }
  const providerId = (requestedProvider === 'naraRouter' ? 'nara-router' : requestedProvider) as 'opencode' | 'nara-router';
  if (providerId === 'nara-router') {
    const naraKey = Deno.env.get('LLM_API_KEY_1');
    const naraUrlRaw = Deno.env.get('LLM_API_URL_1');
    const naraModel = Deno.env.get('LLM_MODEL_CORE_1');
    if (!naraKey) return json({ error: 'NaraRouter is not configured. Add LLM_API_KEY_1 to Supabase Edge Function secrets.', provider: 'nara-router' }, 503);
    if (!naraUrlRaw) return json({ error: 'NaraRouter is not configured. Add LLM_API_URL_1 to Supabase Edge Function secrets.', provider: 'nara-router' }, 503);
    if (!naraModel) return json({ error: 'NaraRouter model is not configured. Add LLM_MODEL_CORE_1 to Supabase Edge Function secrets.', provider: 'nara-router' }, 503);
    let naraUrl: URL;
    try { naraUrl = new URL(naraUrlRaw); } catch { return json({ error: 'LLM_API_URL_1 must be a valid HTTPS URL', provider: 'nara-router' }, 500); }
    if (naraUrl.protocol !== 'https:' && !(naraUrl.protocol === 'http:' && (naraUrl.hostname === 'localhost' || naraUrl.hostname === '127.0.0.1'))) {
      return json({ error: 'LLM_API_URL_1 must use HTTPS (or http localhost in local development)', provider: 'nara-router' }, 500);
    }
    const naraValidTiers = ['Aether Pro', 'Aether Core', 'Aether Light', 'Aether Vision'];
    let naraModelTier = 'Aether Core';
    if (typeof payload.model === 'string') naraModelTier = payload.model;
    if (!naraValidTiers.includes(naraModelTier)) return json({ error: 'Unsupported model tier', provider: 'nara-router' }, 400);
    const { data: naraAllowed, error: naraQuotaError } = await supabase.rpc('consume_chat_quota');
    if (naraQuotaError) { console.error('Chat quota check failed:', naraQuotaError.message); return json({ error: 'Chat service is not ready. Apply the reviewed database migration first.', provider: 'nara-router' }, 503); }
    if (naraAllowed !== true) return json({ error: 'Rate limit reached. Please wait a minute and try again.', provider: 'nara-router' }, 429);
    let naraUpstream: Response;
    try {
      naraUpstream = await fetch(naraUrl.toString(), {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + naraKey, 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify({ model: naraModel, messages, stream: !agentMode, ...(agentMode ? {} : { stream_options: { include_usage: true } }), ...(temperature !== undefined ? { temperature } : {}), ...(webSearch ? { plugins: [{ id: 'web', max_results: 5 }] } : {}), ...(agentMode ? { tools: sanitizeAgentTools(payload.tools), tool_choice: sanitizeToolChoice(payload.tool_choice) } : {}) }),
        signal: AbortSignal.timeout(90000),
      });
    } catch (error) {
      console.error('NaraRouter request failed:', error instanceof Error ? error.message : 'unknown error');
      return json({ error: 'AI provider is temporarily unavailable', provider: 'nara-router' }, 502);
    }
    if (!naraUpstream.ok) {
      console.error('NaraRouter returned HTTP', naraUpstream.status, 'model', naraModel);
      const naraStatus = naraUpstream.status;
      let naraErr = 'AI provider rejected the request';
      if (naraStatus === 401) naraErr = 'NaraRouter authentication failed';
      else if (naraStatus === 402) naraErr = 'NaraRouter credits/billing may be exhausted';
      else if (naraStatus === 429) naraErr = 'NaraRouter rate limit reached';
      else if (naraStatus >= 500) naraErr = 'NaraRouter provider error';
      return json({ error: naraErr, providerStatus: naraStatus, model: naraModel, provider: 'nara-router' }, 502);
    }
    if (agentMode) { let naraResult: unknown; try { naraResult = await naraUpstream.json(); } catch { return json({ error: 'AI provider returned an invalid response', providerStatus: naraUpstream.status, model: naraModel, provider: 'nara-router' }, 502); } return json(naraResult); }
    if (!naraUpstream.body) return json({ error: 'AI provider returned an empty stream', provider: 'nara-router' }, 502);
    return new Response(naraUpstream.body, { status: 200, headers: { ...corsHeaders, 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no' } });
  }
  // Default provider 'opencode' continues below UNCHANGED (backward compatible).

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
        stream: !agentMode,
        ...(agentMode ? {} : { stream_options: { include_usage: true } }),
        ...(temperature !== undefined ? { temperature } : {}),
        ...(webSearch ? { plugins: [{ id: 'web', max_results: 5 }] } : {}),
        ...(agentMode ? { tools: sanitizeAgentTools(payload.tools), tool_choice: sanitizeToolChoice(payload.tool_choice) } : {}),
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
  if (agentMode) {
    // Real OpenAI-compatible tool-calling response; no provider body leaks on error.
    let result: unknown;
    try { result = await upstream.json(); }
    catch { return json({ error: 'AI provider returned an invalid response', providerStatus: upstream.status, model }, 502); }
    return json(result);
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
