import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const workflow = read('../../.github/workflows/apply-migrations.yml');
const ci = read('../../.github/workflows/ci.yml');
const script = read('../../scripts/apply-migrations.mjs');
const applyList = read('../../supabase/migrations/APPLY');
const customSkills = read('../../supabase/migrations/0012_custom_skills.sql');
const ownerStats = read('../../supabase/migrations/0011_owner_stats.sql');

describe('reviewed migration workflow', () => {
  it('is opt-in on backend-deploy only and never triggers on arbitrary pushes', () => {
    expect(workflow).toContain('branches: [backend-deploy]');
    expect(workflow).toContain("'supabase/migrations/APPLY'");
    expect(workflow).toContain("'scripts/apply-migrations.mjs'");
    expect(workflow).not.toMatch(/pull_request:/);
    expect(workflow).not.toContain('push:\n    branches: [master]');
  });

  it('uses repository secrets and never hardcodes a token', () => {
    expect(workflow).toContain('${{ secrets.SUPABASE_ACCESS_TOKEN }}');
    expect(workflow).toContain('${{ secrets.SUPABASE_PROJECT_ID }}');
    expect(workflow).not.toMatch(/sbp_[A-Za-z0-9]/);
    expect(script).not.toMatch(/sbp_[A-Za-z0-9]/);
    expect(script).toContain('api.supabase.com/v1/projects');
  });

  it('only applies the explicit allowlist with validated filenames and guards', () => {
    expect(script).toContain('supabase/migrations/APPLY');
    expect(script).toContain('Refusing unexpected migration filename');
    expect(script).toContain("label: 'drop table'");
    expect(script).toContain("label: 'grant to anon/public'");
    expect(script).toContain('already recorded in schema_migrations');
    expect(script).toContain('function executableSql');
    expect(script).toContain('assertSafe(file, sql)');
    expect(script).toContain('verification');
  });

  it('queues only reviewed additive migrations', () => {
    const entries = applyList.split(/\r?\n/).map((line) => line.replace(/#.*$/, '').trim()).filter(Boolean);
    for (const entry of entries) expect(entry).toMatch(/^\d{4}_[a-z0-9_]+\.sql$/);
    expect(ownerStats).toContain('create or replace function public.owner_stats()');
    expect(ownerStats).toContain('revoke all on function public.owner_stats() from public;');
    expect(customSkills).toContain('create table if not exists public.custom_skills');
    expect(customSkills).toContain('enable row level security');
    expect(customSkills).toContain('grant select, insert, update, delete on table public.custom_skills to authenticated;');
    expect(customSkills).not.toMatch(/\bdrop table\b/i);
    const anonRevoke = read('../../supabase/migrations/0013_owner_stats_anon_revoke.sql');
    expect(anonRevoke).toContain('revoke all on function public.owner_stats() from anon;');
    const tableAnonRevoke = read('../../supabase/migrations/0014_custom_skills_anon_revoke.sql');
    expect(tableAnonRevoke).toContain('revoke all on table public.custom_skills from anon;');
  });

  it('keeps the allowlist validation in CI', () => {
    expect(ci).toContain('DRY_RUN=1 node scripts/apply-migrations.mjs');
  });
});
