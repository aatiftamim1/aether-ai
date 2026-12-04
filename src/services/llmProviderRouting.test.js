import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const llm = read('./llm.js');
const home = read('../pages/Home.jsx');
const agent = read('./agentRuntime.js');
const settings = read('../pages/Settings.jsx');

describe('AI provider routing', () => {
  it('keeps OpenCode default and sends explicit provider selection to the secure chat Edge Function', () => {
    expect(llm).toContain("selectedProvider = 'opencode'");
    expect(llm).toContain('provider: selectedProvider');
    expect(home).toContain('selectedProvider: provider');
  });

  it('routes Cloudflare Workers AI through the authenticated preview Worker only', () => {
    expect(llm).toContain('VITE_CLOUDFLARE_AI_URL');
    expect(llm).toContain("endpoint + '/chat'");
    expect(llm).toContain('Authorization: \'Bearer \' + token');
    expect(llm).toContain('consume_chat_quota');
    expect(llm).toContain('does not include web search');
    expect(llm).toContain('accepts text messages only');
  });

  it('does not pretend the free Cloudflare model supports agent tools', () => {
    expect(llm).toContain('does not support agent tool-calling');
    expect(agent).toContain('selectedProvider: provider');
  });

  it('exposes only non-secret provider selection in Settings', () => {
    expect(settings).toContain('value={provider}');
    expect(settings).toContain('nara-router');
    expect(settings).toContain('cloudflare-workers-ai');
    expect(settings).not.toMatch(/api[_-]?key|secret|bearer/i);
  });
});
