// Browser-safe Supabase client for AETHER AI.
// Only the publishable/legacy anon key belongs here. Never expose secret/service-role keys.
import { createClient } from '@supabase/supabase-js';

const env = import.meta.env || {};
export const SUPABASE_URL = env.VITE_SUPABASE_URL || '';
export const SUPABASE_PUBLIC_KEY = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY || '';

export function supabaseConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_PUBLIC_KEY);
}

export const supabase = supabaseConfigured()
  ? createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'aether.supabase.auth',
      },
    })
  : null;

export async function supabasePing() {
  if (!supabase) return { ok: false, reason: 'not configured (set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY)' };
  try {
    const { error } = await supabase.auth.getSession();
    if (error) return { ok: false, reason: error.message };
    return { ok: true, reason: 'Supabase client configured; local session check passed' };
  } catch (e) {
    return { ok: false, reason: String(e?.message || e) };
  }
}
