#!/usr/bin/env node
// Read-only database-safety verification for Supabase.
//
// Checks (nothing is written, no data is changed, no DDL is run, no OS commands
// or server-side files are used through SQL):
//   1. RLS is enabled on every public application table.
//   2. public.custom_skills has exactly the expected owner-only policy
//      (authenticated, ALL, user_id = auth.uid() in USING and WITH CHECK).
//   3. anon has no SELECT/INSERT/UPDATE/DELETE privilege on public.custom_skills.
//   4. Every SECURITY DEFINER public function has a pinned search_path and
//      no PUBLIC execute grant.
//   5. public.owner_stats(): anon cannot execute, authenticated can,
//      and it is SECURITY DEFINER with pinned search_path.
//
// Inputs: SUPABASE_ACCESS_TOKEN, SUPABASE_PROJECT_ID (GitHub secrets).
// Exit code 1 on any failed check or API error. Token is never printed.

const token = process.env.SUPABASE_ACCESS_TOKEN || '';
const project = process.env.SUPABASE_PROJECT_ID || '';
const API = project ? `https://api.supabase.com/v1/projects/${project}/database/query` : '';

const failures = [];

function fail(message) {
  console.error(`::error::${message}`);
  process.exit(1);
}

function check(label, ok, detail = '') {
  if (ok) console.log(`ok: ${label}`);
  else {
    failures.push(label);
    console.error(`::error::${label}${detail ? ` — ${detail}` : ''}`);
  }
}

function parseRows(text) {
  if (!text) return [];
  try {
    const value = JSON.parse(text);
    if (Array.isArray(value)) return value;
    if (value && Array.isArray(value.result)) return value.result;
    if (typeof value === 'string') {
      const nested = JSON.parse(value);
      if (Array.isArray(nested)) return nested;
    }
    return [];
  } catch {
    return [];
  }
}

async function query(sql) {
  const response = await fetch(API, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: sql }),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`Management API ${response.status}: ${text.slice(0, 1500)}`);
  return { text, rows: parseRows(text) };
}

async function main() {
  if (!token) fail('Missing SUPABASE_ACCESS_TOKEN.');
  if (!project) fail('Missing SUPABASE_PROJECT_ID.');

  // 1. RLS on every public base table
  const { rows: rlsRows } = await query(
    `select count(*)::int as total,
            count(*) filter (where not c.relrowsecurity)::int as without_rls
     from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r';`,
  );
  const rls = rlsRows[0] || {};
  check(
    `row level security enabled on all public tables (${rls.total ?? '?'} tables)`,
    Number(rls.without_rls) === 0 && Number(rls.total) > 0,
    `${rls.without_rls} table(s) without RLS`,
  );

  // 2. custom_skills owner-only policy
  const { rows: policyRows } = await query(
    `select policyname, cmd, roles::text as roles, qual::text as using_expr, with_check::text as with_check
     from pg_policies where schemaname = 'public' and tablename = 'custom_skills';`,
  );
  const policy = policyRows.find((p) => p.policyname === 'custom_skills_owner') || policyRows[0];
  const roles = (policy?.roles || '').replace(/[{}"]/g, '').split(',').map((r) => r.trim());
  const hasAuthOnly = roles.includes('authenticated') && !roles.includes('anon') && !roles.includes('public') && !roles.includes('PUBLIC');
  const scopeOk = policy
    && policy.cmd === 'ALL'
    && /user_id\s*=\s*auth\.uid\(\)/.test(policy.using_expr || '')
    && /user_id\s*=\s*auth\.uid\(\)/.test(policy.with_check || '');
  check('custom_skills has exactly the owner-only RLS policy', policyRows.length === 1 && scopeOk && hasAuthOnly, JSON.stringify(policyRows));

  // 3. anon has no table privilege on custom_skills
  const { rows: anonRows } = await query(
    `select has_table_privilege('anon','public.custom_skills','SELECT') as sel,
            has_table_privilege('anon','public.custom_skills','INSERT') as ins,
            has_table_privilege('anon','public.custom_skills','UPDATE') as upd,
            has_table_privilege('anon','public.custom_skills','DELETE') as del;`,
  );
  const anon = anonRows[0] || {};
  check(
    'anon has no SELECT/INSERT/UPDATE/DELETE on custom_skills',
    anon.sel === false && anon.ins === false && anon.upd === false && anon.del === false,
    JSON.stringify(anon),
  );

  // 4. SECURITY DEFINER functions: pinned search_path + no PUBLIC execute
  const { rows: secdefRows } = await query(
    `select p.proname,
            coalesce(array_to_string(p.proconfig, ','), '') as proconfig,
            coalesce(p.proacl::text, '') as proacl
     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.prosecdef order by 1;`,
  );
  for (const fn of secdefRows) {
    check(`SECURITY DEFINER ${fn.proname}() pins search_path`, /(^|,)search_path=/.test(fn.proconfig), fn.proconfig);
    const aclItems = (fn.proacl || '').replace(/^\{|\}$/g, '').split(',').map((item) => item.trim()).filter(Boolean);
    const hasPublic = aclItems.some((item) => item.startsWith('='));
    check(`SECURITY DEFINER ${fn.proname}() has no PUBLIC execute`, !hasPublic, fn.proacl);
  }

  // 5. owner_stats() grant surface
  const { rows: statsRows } = await query(
    `select p.prosecdef,
            has_function_privilege('anon','public.owner_stats()','EXECUTE') as anon_exec,
            has_function_privilege('authenticated','public.owner_stats()','EXECUTE') as auth_exec
     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = 'owner_stats';`,
  );
  const stats = statsRows[0];
  check('public.owner_stats() exists', Boolean(stats));
  if (stats) {
    check('owner_stats() is SECURITY DEFINER', stats.prosecdef === true);
    check('owner_stats() anon cannot execute', stats.anon_exec === false, String(stats.anon_exec));
    check('owner_stats() authenticated can execute', stats.auth_exec === true, String(stats.auth_exec));
  }

  if (failures.length) fail(`${failures.length} database-safety check(s) failed.`);
  console.log('All read-only database-safety checks passed. No data was changed.');
}

main().catch((error) => fail(error?.message || String(error)));
