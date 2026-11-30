#!/usr/bin/env node
// Applies an explicit allowlist of reviewed Supabase migration files through the
// Supabase Management API. Never prints the access token.
//
// Inputs (environment):
//   SUPABASE_ACCESS_TOKEN  personal access token (GitHub secret)
//   SUPABASE_PROJECT_ID    project ref (GitHub secret)
//   MIGRATION_FILES        optional comma-separated filenames; otherwise the
//                          allowlist is read from supabase/migrations/APPLY
//
// Safety:
//   - only files matching NN_[a-z0-9_]+.sql under supabase/migrations
//   - refuses destructive statements that are not part of the reviewed set
//   - skips migrations already recorded by name in schema_migrations
//   - verifies the expected table/function exists after applying
//   - fails the job on any API or verification error

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const token = process.env.SUPABASE_ACCESS_TOKEN || '';
const project = process.env.SUPABASE_PROJECT_ID || '';
const dryRun = process.env.DRY_RUN === '1';
const migrationsDir = join(process.cwd(), 'supabase', 'migrations');
const API = project ? `https://api.supabase.com/v1/projects/${project}/database/query` : '';
const FILE_RE = /^\d{4}_[a-z0-9_]+\.sql$/;

const FORBIDDEN = [
  { label: 'drop table', re: /\bdrop\s+table\b/i },
  { label: 'truncate', re: /\btruncate\b/i },
  { label: 'delete from', re: /\bdelete\s+from\b/i },
  { label: 'drop schema/database', re: /\bdrop\s+(?:schema|database)\b/i },
  { label: 'drop column/constraint', re: /\balter\s+table\b[^\n;]*\bdrop\s+(?:column|constraint)\b/i },
  { label: 'grant to anon/public', re: /\bgrant\s+[^\n;]*\bto\s+(?:anon|public)\b/i },
];

// Comments legitimately mention words like "drop table" or "grant ... to anon"
// while explaining why an operation is safe. Strip comments before scanning so
// only executable SQL is checked.
function executableSql(sql) {
  return sql.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/--[^\n]*/g, ' ');
}

function assertSafe(file, sql) {
  const body = executableSql(sql);
  for (const rule of FORBIDDEN) {
    if (rule.re.test(body)) fail(`Refusing ${file}: contains forbidden pattern (${rule.label}).`);
  }
}

const VERIFY = [
  {
    match: /owner_stats/,
    label: 'public.owner_stats()',
    sql: "select count(*)::int as found from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'owner_stats';",
  },
  {
    match: /custom_skills/,
    label: 'public.custom_skills with RLS',
    sql: "select count(*)::int as found from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relname = 'custom_skills' and c.relrowsecurity = true;",
  },
];

function fail(message) {
  console.error(`::error::${message}`);
  process.exit(1);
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
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query: sql }),
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`Management API ${response.status}: ${text.slice(0, 1500)}`);
  }
  return { text, rows: parseRows(text) };
}

function versionFor(offsetSeconds) {
  const date = new Date(Date.now() + offsetSeconds * 1000);
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}`;
}

function escapeArrayLiteral(sql) {
  const tag = '$aether_migration$';
  if (sql.includes(tag)) throw new Error('Migration SQL contains the array quoting tag.');
  return `array[${tag}${sql}${tag}]::text[]`;
}

function readAllowlist() {
  const fromInput = String(process.env.MIGRATION_FILES || '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
  if (fromInput.length) return fromInput;

  const applyFile = join(migrationsDir, 'APPLY');
  if (!existsSync(applyFile)) {
    console.log('No MIGRATION_FILES input and no supabase/migrations/APPLY file; nothing to do.');
    return [];
  }
  return readFileSync(applyFile, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.replace(/#.*$/, '').trim())
    .filter(Boolean);
}

async function main() {
  if (!dryRun && !token) fail('Missing SUPABASE_ACCESS_TOKEN.');
  if (!dryRun && !project) fail('Missing SUPABASE_PROJECT_ID.');

  const files = readAllowlist();
  if (!files.length) {
    console.log('Migration allowlist is empty; no database change performed.');
    return;
  }

  if (dryRun) {
    for (const file of files) {
      if (!FILE_RE.test(file)) fail(`Refusing unexpected migration filename: ${file}`);
      const path = join(migrationsDir, file);
      if (!existsSync(path)) fail(`Migration file not found: ${file}`);
      const sql = readFileSync(path, 'utf8');
      if (!sql.trim()) fail(`Migration file is empty: ${file}`);
      assertSafe(file, sql);
      console.log(`DRY RUN ok: ${file} (${sql.length} bytes).`);
    }
    console.log(`DRY RUN would apply ${files.length} migration(s); no database change performed.`);
    return;
  }

  const recorded = new Set();
  try {
    const { rows } = await query('select name from supabase_migrations.schema_migrations;');
    for (const row of rows) {
      if (row && typeof row.name === 'string') recorded.add(row.name);
    }
  } catch (error) {
    fail(`Could not read migration history: ${error.message}`);
  }

  let applied = 0;
  for (const [index, file] of files.entries()) {
    if (!FILE_RE.test(file)) fail(`Refusing unexpected migration filename: ${file}`);
    const path = join(migrationsDir, file);
    if (!existsSync(path)) fail(`Migration file not found: ${file}`);
    const sql = readFileSync(path, 'utf8');
    if (!sql.trim()) fail(`Migration file is empty: ${file}`);
    assertSafe(file, sql);

    const name = file.replace(/^\d+_/, '').replace(/\.sql$/, '');
    if (recorded.has(name)) {
      console.log(`Skipping ${file}: already recorded in schema_migrations as "${name}".`);
      continue;
    }

    console.log(`Applying ${file} (${sql.length} bytes)...`);
    try {
      await query(sql);
    } catch (error) {
      fail(`${file} failed: ${error.message}`);
    }

    const version = versionFor(index);
    try {
      await query(
        `insert into supabase_migrations.schema_migrations (version, name, statements, created_by) ` +
        `values ('${version}', '${name}', ${escapeArrayLiteral(sql)}, 'github-actions') ` +
        `on conflict (version) do nothing;`,
      );
    } catch (error) {
      fail(`${file} applied but migration history insert failed: ${error.message}`);
    }

    const check = VERIFY.find((entry) => entry.match.test(name));
    if (check) {
      try {
        const { rows } = await query(check.sql);
        if (Number(rows?.[0]?.found) !== 1) fail(`${file} applied but verification failed for ${check.label}.`);
        console.log(`Verified ${check.label}.`);
      } catch (error) {
        fail(`${file} verification error: ${error.message}`);
      }
    }

    recorded.add(name);
    applied += 1;
  }

  console.log(applied ? `Applied ${applied} migration(s) successfully.` : 'All allowlisted migrations were already recorded; nothing changed.');
}

main().catch((error) => fail(error?.message || String(error)));
