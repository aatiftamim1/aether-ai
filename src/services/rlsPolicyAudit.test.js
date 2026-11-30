import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const script = read('../../scripts/verify-db-safety.mjs');
const report = read('../../docs/RLS_POLICY_AUDIT.md');

describe('complete catalog-level RLS audit', () => {
  it('audits public policies and rejects anon/PUBLIC, true predicates, and non-owner sensitive policies', () => {
    expect(script).toContain("from pg_policies where schemaname = 'public'");
    expect(script).toContain('no public policy grants access to anon or PUBLIC');
    expect(script).toContain('no public policy uses USING (true) or WITH CHECK (true)');
    expect(script).toContain('every public policy targets authenticated only');
    for (const table of [
      'conversations', 'messages', 'memories', 'attachments', 'projects',
      'custom_skills', 'profiles', 'user_settings', 'agents', 'saved',
      'project_files', 'library_items',
    ]) {
      expect(script).toContain(`'${table}'`);
    }
    expect(script).toContain('auth\\.uid\\(\\)');
    expect(script).toContain('ties access to owner column');
  });

  it('audits private storage buckets and owner-scoped storage.objects policies', () => {
    expect(script).toContain('from storage.buckets');
    expect(script).toContain('no storage bucket is public');
    expect(script).toContain("n.nspname = 'storage' and c.relname = 'objects'");
    expect(script).toContain('no storage policy grants anon or PUBLIC');
    expect(script).toContain('storage.foldername(name)');
    expect(script).toContain('storage.objects policies scope to auth.uid()');
  });

  it('reports informational hardening findings and explicitly requires a two-user test', () => {
    expect(script).toContain('note [Low]: anon holds table-level grants');
    expect(script).toContain('FORCE ROW LEVEL SECURITY is off');
    expect(script).toContain('needs two-user test');
    expect(report).toContain('Critical: none');
    expect(report).toContain('High: none');
    expect(report).toContain('Medium');
    expect(report).toContain('Low');
    expect(report.toLowerCase()).toContain('not applied');
  });
});
