// AETHER AI — authenticated OpenRouter Image API proxy.
// Provider credentials stay in Edge Function secrets; requests are user-authenticated and quota-limited.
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

const allowedAspectRatios = new Set(['1:1', '3:2', '2:3', '4:3', '3:4', '16:9', '9:16', '21:9']);

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const token = getBearerToken(req.headers.get('Authorization'));
  if (!token) return json({ error: 'Authentication required' }, 401);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  if (!supabaseUrl) return json({ error: 'Backend is not configured' }, 503);
  // Never trust a caller-supplied apikey for the server-side Supabase client.
  const supabaseApiKey =
    Deno.env.get('SUPABASE_ANON_KEY') ||
    Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ||
    Deno.env.get('SUPABASE_PUBLISHABLE_DEFAULT_KEY') ||
    '';
  if (!supabaseApiKey) return json({ error: 'Backend is not configured' }, 503);
  const supabase = createClient(supabaseUrl, supabaseApiKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });

  const { data: authData, error: authError } = await supabase.auth.getUser(token);
  if (authError || !authData.user) return json({ error: 'Invalid or expired session' }, 401);

  const length = Number(req.headers.get('content-length') || 0);
  if (length > 8_000) return json({ error: 'Request is too large' }, 413);
  let payload: { prompt?: unknown; aspectRatio?: unknown };
  try {
    const raw = await req.text();
    if (raw.length > 8_000) return json({ error: 'Request is too large' }, 413);
    payload = JSON.parse(raw);
  } catch {
    return json({ error: 'Request body must be valid JSON' }, 400);
  }

  const prompt = typeof payload.prompt === 'string' ? payload.prompt.trim() : '';
  if (!prompt) return json({ error: 'Prompt is required' }, 400);
  if (prompt.length > 2_000) return json({ error: 'Prompt is too long (max 2000 characters)' }, 400);
  const aspectRatio = typeof payload.aspectRatio === 'string' ? payload.aspectRatio : '1:1';
  if (!allowedAspectRatios.has(aspectRatio)) return json({ error: 'Unsupported aspect ratio' }, 400);

  const providerKey = Deno.env.get('LLM_API_KEY');
  if (!providerKey) return json({ error: 'AI provider is not configured. Add LLM_API_KEY to Supabase Edge Function secrets.' }, 503);

  const model = Deno.env.get('LLM_IMAGE_MODEL') || 'google/gemini-2.5-flash-image';
  const providerUrl = Deno.env.get('LLM_IMAGE_API_URL') || 'https://openrouter.ai/api/v1/images';
  let parsedUrl: URL;
  try { parsedUrl = new URL(providerUrl); }
  catch { return json({ error: 'LLM_IMAGE_API_URL must be a valid URL' }, 500); }
  if (parsedUrl.protocol !== 'https:' || parsedUrl.hostname !== 'openrouter.ai') {
    return json({ error: 'LLM_IMAGE_API_URL must use the trusted OpenRouter HTTPS endpoint' }, 500);
  }

  const { data: allowed, error: quotaError } = await supabase.rpc('consume_image_quota');
  if (quotaError) {
    console.error('Image quota check failed:', quotaError.message);
    return json({ error: 'Image Studio is not ready. Apply the reviewed image quota migration first.' }, 503);
  }
  if (allowed !== true) return json({ error: 'Daily image limit reached (5 generations per 24 hours).' }, 429);

  let upstream: Response;
  try {
    upstream = await fetch(providerUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${providerKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ model, prompt, aspect_ratio: aspectRatio, n: 1 }),
      signal: AbortSignal.timeout(120_000),
    });
  } catch (error) {
    console.error('Image provider request failed:', error instanceof Error ? error.message : 'unknown error');
    return json({ error: 'Image provider is temporarily unavailable' }, 502);
  }

  if (!upstream.ok) {
    console.error('Image provider returned HTTP', upstream.status, 'model', model);
    if (upstream.status === 402) {
      return json({ error: 'Image provider credits/billing may be exhausted.', providerStatus: upstream.status, model }, 502);
    }
    return json({ error: 'Image provider rejected the request', providerStatus: upstream.status, model }, 502);
  }

  let result: { data?: Array<{ b64_json?: unknown; media_type?: unknown }>; usage?: { cost?: unknown } };
  try { result = await upstream.json(); }
  catch { return json({ error: 'Image provider returned an invalid response' }, 502); }

  const image = result.data?.[0];
  const base64 = typeof image?.b64_json === 'string' ? image.b64_json : '';
  if (!base64 || base64.length > 20_000_000 || !/^[A-Za-z0-9+/]*={0,2}$/.test(base64)) {
    return json({ error: 'Image provider returned no valid image data' }, 502);
  }
  const allowedMediaTypes = new Set(['image/png', 'image/jpeg', 'image/webp']);
  const mediaType = typeof image?.media_type === 'string' && allowedMediaTypes.has(image.media_type)
    ? image.media_type
    : 'image/png';
  const cost = typeof result.usage?.cost === 'number' && Number.isFinite(result.usage.cost)
    ? result.usage.cost
    : undefined;

  return json({
    imageDataUrl: `data:${mediaType};base64,${base64}`,
    model,
    ...(cost !== undefined ? { cost } : {}),
  });
});
