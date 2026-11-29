// Secure owner-role resolution (backend-deploy).
// Uses Supabase Auth session + server-side `public.has_owner()`. 
// NOT frontend email check; NOT hardcoded UUID/email; NOT trusting client owner flag.
// `owner_roles` (applied `0003`): user_id, role, granted_at, granted_by. NOT exposing secrets.
// NOTE: real `has_owner` call must be made as an authenticated user; NOT verified here.
import { supabase, supabaseConfigured } from './supabase.js';

/**
 * Resolve owner status for the current authenticated user.
 * Returns { ok, isOwner, reason }. Never throws; not fake success.
 * `isOwner=true` ONLY if `public.has_owner()` returns boolean true for `auth.uid()`.
 * (Frontend hiding is not security; backend/RLS still enforces.)
 */
export async function resolveOwner() {
  if (!supabase || !supabaseConfigured()) return { ok: false, isOwner: false, reason: 'supabase not configured' };
  try {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    // session restoration / expired-session errors -> safe not-owner; distinguishable, not swallowed as owner
    if (sessionError) return { ok: false, isOwner: false, reason: 'session error: ' + sessionError.message };
    const token = sessionData?.session?.access_token;
    if (!token) return { ok: false, isOwner: false, reason: 'not authenticated' };
    // user identity from authenticated session; server-side has_owner() uses auth.uid(); no email/UUID hardcoded
    const { data, error } = await supabase.rpc('has_owner');
    if (error) return { ok: false, isOwner: false, reason: error.message };
    return { ok: true, isOwner: data === true, reason: data === true ? 'owner' : 'not owner' };
  } catch (e) {
    return { ok: false, isOwner: false, reason: String(e?.message || e) };
  }
}

/** Boolean convenience. false on any error / not authenticated. */
export async function isOwner() {
  const r = await resolveOwner();
  return r.ok && r.isOwner === true;
}
