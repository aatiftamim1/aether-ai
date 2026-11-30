import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const ci = read('../../.github/workflows/ci.yml');
const script = read('../../scripts/verify-db-safety.mjs');

describe('read-only database-safety check', () => {
  it('is wired into CI as a push-only job with required secrets and no token leakage', () => {
    expect(ci).toContain('db-safety:');
    expect(ci).toContain('Verify read-only database safety');
    expect(ci).toContain("if: github.event_name == 'push'");
    expect(ci).toContain('${{ secrets.SUPABASE_ACCESS_TOKEN }}');
    expect(ci).toContain('${{ secrets.SUPABASE_PROJECT_ID }}');
    expect(ci).toContain('node scripts/verify-db-safety.mjs');
    expect(ci).not.toMatch(/sbp_[A-Za-z0-9]/);
    expect(script).not.toMatch(/sbp_[A-Za-z0-9]/);
  });

  it('issues only read-only queries against the Management API', () => {
    expect(script).toContain('database/query');
    // No DDL/DML verbs in any query string.
    expect(script).not.toMatch(/\b(insert\s+into|update\s+\w+\s+set|delete\s+from|create\s+table|drop\s+table|alter\s+table|truncate)\b/i);
    // Never read server-side files or run OS commands through SQL.
    expect(script).not.toMatch(/pg_read_file|pg_ls_dir|lo_import|COPY\s+FROM\s+PROGRAM|COPY\s+FROM\s+'/i);
  });

  it('checks RLS, the custom_skills owner policy, anon privileges and SECURITY DEFINER surface', () => {
    expect(script).toContain('relrowsecurity');
    expect(script).toContain("tablename = 'custom_skills'");
    expect(script).toContain('custom_skills_owner');
    expect(script).toContain("has_table_privilege('anon','public.custom_skills','SELECT')");
    expect(script).toContain("has_table_privilege('anon','public.custom_skills','INSERT')");
    expect(script).toContain("has_table_privilege('anon','public.custom_skills','UPDATE')");
    expect(script).toContain("has_table_privilege('anon','public.custom_skills','DELETE')");
    expect(script).toContain('user_id\\s*=\\s*auth\\.uid\\(\\)');
    expect(script).toContain('prosecdef');
    expect(script).toContain('search_path');
    expect(script).toContain('PUBLIC execute');
    expect(script).toContain("public.owner_stats()");
    expect(script).toContain("has_function_privilege('anon','public.owner_stats()','EXECUTE')");
    expect(script).toContain("has_function_privilege('authenticated','public.owner_stats()','EXECUTE')");
  });

  it('fails loudly instead of reporting fake green', () => {
    expect(script).toContain('::error::');
    expect(script).toContain('process.exit(1)');
    expect(script).toContain('No data was changed');
  });
});
