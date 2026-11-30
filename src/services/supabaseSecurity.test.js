import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const srcRoot = fileURLToPath(new URL('../', import.meta.url));
const supabase = readFileSync(new URL('./supabase.js', import.meta.url), 'utf8');

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (/\.(js|jsx|ts|tsx|mjs|cjs)$/.test(name)) out.push(full);
  }
  return out;
}

describe('Supabase browser security', () => {
  it('uses only a public publishable/anon key, never a service-role secret', () => {
    expect(supabase).toContain('VITE_SUPABASE_PUBLISHABLE_KEY');
    expect(supabase).not.toContain('SERVICE_ROLE_KEY');
    expect(supabase).not.toMatch(/sb_secret/i);
    expect(supabase).not.toContain('SUPABASE_SERVICE_ROLE_KEY');
    expect(supabase).not.toMatch(/service[_-]role\s*[:=]/i);
  });

  it('does not reference service-role keys or secret keys anywhere in shipped source', () => {
    const offenders = [];
    for (const file of walk(srcRoot)) {
      if (file.endsWith('.test.js') || file.endsWith('.test.jsx')) continue; // assertions may name the forbidden strings
      const text = readFileSync(file, 'utf8');
      if (/SUPABASE_SERVICE_ROLE_KEY\s*=|service_role\s*[:=]|service-role\s*[:=]|sb_secret_[A-Za-z0-9]/.test(text)) {
        offenders.push(file);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('keeps RLS/JWT intact: no verify_jwt:false, no RLS disable', () => {
    const offenders = [];
    for (const file of walk(srcRoot)) {
      if (file.endsWith('.test.js') || file.endsWith('.test.jsx')) continue;
      const text = readFileSync(file, 'utf8');
      if (/verify_jwt\s*:\s*false|verify_jwt=false|disable.*row level security|drop policy/i.test(text)) offenders.push(file);
    }
    expect(offenders).toEqual([]);
  });
});
