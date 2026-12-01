import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const home = read('../pages/Home.jsx');
const chatInput = read('../components/ChatInput.jsx');
const contextPanel = read('../components/ContextPanel.jsx');
const css = read('../styles/luxury-system.css');
const llm = read('./llm.js');
const imageService = read('./imageService.js');

describe('mobile chat layout + accessible labels', () => {
  it('shows friendly skill names, no raw skill prefix or technical slug', () => {
    expect(home).not.toMatch(/skill:\s*\{/i);
    expect(home).not.toMatch(/Skill:\s*\{/);
    expect(home).toContain('skill-chip');
    expect(home).toContain('{s.name}');
    expect(home).toContain('key={s.slug}'); // slug only as key, not displayed
    expect(home).toContain('aria-label={`Active skill: ${s.name}`}');
    expect(contextPanel).not.toMatch(/Skill:\s*\{/);
  });

  it('supports wrapping/scrolling chips + readable text on small screens', () => {
    expect(css).toContain('.skill-suggestions');
    expect(css).toContain('flex-wrap: wrap');
    expect(css).toContain('overflow-x: auto');
    expect(css).toContain('overflow-wrap: anywhere');
    expect(css).toContain('max-width: 100%');
  });

  it('reorganizes header actions on small screens', () => {
    expect(css).toContain('.topbar {');
    expect(css).toContain('flex-wrap: wrap');
    expect(css).toContain('.topbar-title { flex: 1 1 100%;');
    expect(css).toContain('@media (max-width: 480px)');
  });

  it('gives home shortcuts + composer controls 44px tap targets and aria-labels', () => {
    expect(css).toContain('@media (max-width: 520px)');
    expect(css).toContain('min-height: 44px');
    expect(css).toContain('.welcome-utilities .mini-btn');
    expect(css).toContain('.composer-bar .icon-btn');
    expect(chatInput).toContain('aria-label="Attach file"');
    expect(chatInput).toContain('aria-label="Image generation"');
    expect(chatInput).toContain('aria-label="Web search"');
    expect(chatInput).toContain('aria-label="Voice input"');
    expect(chatInput).toContain('aria-label="Send"');
    expect(home).toContain('aria-label="Focus composer"');
    expect(home).toContain('aria-label="Image mode"');
    expect(home).toContain('aria-label="Web search"');
    expect(home).toContain('aria-label="Attach file"');
    expect(home).toContain('aria-label="Voice input"');
    expect(home).toContain('aria-label="AI agents"');
  });
});

describe('honest provider rejection', () => {
  it('surfaces safe providerStatus + model without provider bodies or secrets', () => {
    expect(llm).toContain('providerStatus');
    expect(llm).toContain('provider HTTP');
    expect(llm).toContain('provider credits/billing may be exhausted');
    expect(llm).toContain("typeof body?.model === 'string'");
    expect(llm).not.toMatch(/body:\s*await response\.text\(\)/);
    expect(imageService).toContain('result?.providerStatus');
    expect(imageService).toContain('result?.model');
  });
});
