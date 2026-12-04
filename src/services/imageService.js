import { supabase, supabaseConfigured, SUPABASE_URL, SUPABASE_PUBLIC_KEY } from './supabase.js';

/** Call the authenticated Image Edge Function; provider credentials never enter the browser. */
export async function generateImage({ prompt, aspectRatio = '1:1' } = {}) {
  if (!supabase || !supabaseConfigured()) {
    throw new Error('Supabase is not configured. Add the public project URL and publishable key.');
  }
  const cleanPrompt = String(prompt || '').trim();
  if (!cleanPrompt) throw new Error('Enter an image prompt.');
  if (cleanPrompt.length > 2000) throw new Error('Prompt is too long (max 2000 characters).');

  const { data, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw new Error(sessionError.message);
  const token = data.session?.access_token;
  if (!token) throw new Error('Sign in to AETHER AI before generating images.');

  const response = await fetch(`${SUPABASE_URL}/functions/v1/image`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_PUBLIC_KEY,
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ prompt: cleanPrompt, aspectRatio }),
  });
  const rawBody = (await response.text().catch(() => '')).replace(/^\uFEFF/, '');
  let result = {};
  if (rawBody) {
    try { result = JSON.parse(rawBody); } catch {
      if (/^\s*data:/m.test(rawBody)) {
        throw new Error('Image service returned an unexpected streaming response. Please retry.');
      }
      if (!response.ok) {
        throw new Error(`Image generation failed (HTTP ${response.status}).`);
      }
      throw new Error('Image service returned an invalid response. Please retry.');
    }
  }
  if (!response.ok) {
    const message = result.error?.message || result.error || `Image generation failed (HTTP ${response.status}).`;
    const details = [];
    if (Number.isFinite(Number(result?.providerStatus))) {
      const providerStatus = Number(result.providerStatus);
      details.push(`provider HTTP ${providerStatus}`);
      if (providerStatus === 402) details.push('provider credits/billing may be exhausted');
    }
    if (typeof result?.model === 'string' && result.model) details.push(`model ${result.model}`);
    throw new Error(details.length ? `${message} (${details.join('; ')})` : String(message));
  }
  if (typeof result.imageDataUrl !== 'string' || !/^data:image\/(?:png|jpeg|webp);base64,/.test(result.imageDataUrl)) {
    throw new Error('Image service returned an invalid image.');
  }
  return result;
}
