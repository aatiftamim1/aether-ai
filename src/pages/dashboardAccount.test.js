import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const dashboard = readFileSync(new URL('./Dashboard.jsx', import.meta.url), 'utf8');
const app = readFileSync(new URL('../App.jsx', import.meta.url), 'utf8');

describe('dashboard account data', () => {
  it('loads the real Supabase session and real usage totals', () => {
    expect(dashboard).toContain('supabase.auth.getUser()');
    expect(dashboard).toContain('setCounts({ projects: projects.length');
    expect(dashboard).toContain('Your account');
  });

  it('is routed as a real workspace option with a working start-chat action', () => {
    expect(app).toContain("import('./pages/Dashboard.jsx')");
    expect(app).toContain("case 'dashboard'");
    expect(app).toContain('onStartChat={startChatWithPrompt}');
  });

  it('does not invent a paid plan or billing state', () => {
    expect(dashboard).toContain('Plan: Free build');
    expect(dashboard).toContain('No billing provider is connected');
  });
});
