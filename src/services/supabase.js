// Supabase client for AETHER AI.
// Browser uses only a public publishable/legacy anon key; database access must
// be protected by Supabase Auth + RLS. NEVER expose service_role/secret keys.
import { createClient } from '@supabase/supabase-js';

const env = import.meta.env || {};
const SUPABASE_URL = env.VITE_SUPABASE_URL || '';
const SUPABASE_PUBLIC_KEY = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY || '';

/** True only when the public project URL and key are provided. */
export function supabaseConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_PUBLIC_KEY);
}

/** Supabase client or null when unconfigured. Public key only; RLS is enforced server-side. */
export const supabase = supabaseConfigured()
  ? createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'aether.supabase.auth' },
    })
  : null;

/** Lightweight connection check; returns {ok, reason} and never throws. */
export async function supabasePing() {
  if (!supabase) return { ok: false, reason: 'not configured (set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY)' };
  try {
    const { error } = await supabase.auth.getSession();
    if (error) return { ok: false, reason: error.message };
    return { ok: true, reason: 'reachable' };
  } catch (e) { return { ok: false, reason: String(e?.message || e) }; }
}
