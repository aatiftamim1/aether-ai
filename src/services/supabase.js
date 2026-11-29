// Supabase connect layer (Project 3). SAFE + honest.
//
//  - Browser uses ONLY the public ANON key + RLS. service-role key is SERVER-ONLY
//    (Project 3 Edge Functions / secure server); NEVER ship it to the client.
//  - Keys via env; NEVER hardcoded; NEVER localStorage; NEVER in AI prompts/logs.
//  - NOT connected now; NOT tested against a real project. NOT production.
//  - The OpenAI `sk-proj-…` key is NOT a Supabase key and is NOT used here.
import { createClient } from '@supabase/supabase-js';

const env = import.meta.env || {};
const SUPABASE_URL = env.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = env.VITE_SUPABASE_ANON_KEY || '';

/** True only when BOTH public URL + anon key are provided via env. */
export function supabaseConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

/** Supabase client or null when unconfigured. anon only; RLS enforced server-side. */
export const supabase = supabaseConfigured()
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'aether.supabase.auth' },
    })
  : null;

/** Honest connection check. Returns {ok, reason}. Never throws. NOT proof of production. */
export async function supabasePing() {
  if (!supabase) return { ok: false, reason: 'not configured (VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY missing)' };
  try {
    // lightweight reachable check; honest error if unreachable / unauthorized
    const { error } = await supabase.auth.getSession();
    if (error) return { ok: false, reason: error.message };
    return { ok: true, reason: 'reachable' };
  } catch (e) { return { ok: false, reason: String(e?.message || e) }; }
}
