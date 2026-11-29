/**
 * Retrieve Supabase Auth user UUIDs for authorized owner emails (READ-ONLY).
 *
 * Safe process:
 *  - Server-only. Requires SUPABASE_URL + SUPABASE_SECRET_KEY (service-role)
 *    in the environment. SERVER-ONLY secret; NEVER frontend/VITE_*/commit/print.
 *  - NEVER prints the secret. Prints ONLY { id, email, email_verified, app_role }.
 *  - NEVER invents a UUID. Missing account => prints NOT_REGISTERED.
 *  - NEVER assigns owner / NEVER writes / NEVER modifies user data or DB.
 *
 * Usage (server-side, secrets in env, not chat):
 *   SUPABASE_URL=https://fjzdiezqninvwvbeulnf.supabase.co \
 *   SUPABASE_SECRET_KEY=***  node scripts/retrieve-owner-uuids.mjs
 *
 * Owners (emails): aatifjaan58@gmail.com, rrooxa6@gmail.com
 * After output, add the REAL returned UUIDs to public.owner_roles (SEPARATE
 * reviewed migration + approval). Never guess.
 */
import { createClient } from '@supabase/supabase-js';

const OWNER_EMAILS = ['aatifjaan58@gmail.com', 'rrooxa6@gmail.com'];

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';

function main() {
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
    console.error('MISSING server-only config: SUPABASE_URL + SUPABASE_SECRET_KEY (names only; secret NOT printed).');
    process.exit(2);
  }
  // admin client; secret read server-side only; never printed
  const admin = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

  return admin.auth.admin.listUsers().then(({ data, error }) => {
    if (error) { console.error('listUsers error:', error.message); process.exit(1); }
    const users = data?.users || [];
    const out = OWNER_EMAILS.map((email) => {
      const u = users.find((x) => (x.email || '').toLowerCase() === email.toLowerCase());
      if (!u) return { email, status: 'NOT_REGISTERED', id: null };
      return {
        email: u.email,
        status: 'REGISTERED',
        id: u.id, // real Supabase Auth UUID; not invented
        email_verified: u.email_confirmed_at != null,
        app_role: u.app_metadata?.role ?? null,
      };
    });
    // print ONLY safe fields; NEVER secret
    console.log(JSON.stringify(out, null, 2));
  });
}

main();
