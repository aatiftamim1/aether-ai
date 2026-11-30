import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const layout = read('./layout.css');
const mystic = read('./mystic-gold.css');
const unique = read('./aether-unique.css');
const luxury = read('./luxury-system.css');
const worlds = read('./theme-worlds.css');
const base = read('./base.css');

describe('mobile shell layout', () => {
  it('turns the sidebar into an overlay drawer below 880px', () => {
    expect(layout).toMatch(/@media \(max-width: 880px\) \{[\s\S]*?\.sidebar \{[\s\S]*?position: fixed;[\s\S]*?flex-basis: auto;/);
    expect(layout).toContain('.app.mobile-open .sidebar { transform: translateX(0); }');
    expect(layout).toContain('.app.sidebar-collapsed .sidebar { width: min(82vw, 300px); flex-basis: auto; }');
    expect(mystic).toMatch(/@media \(max-width: 880px\) \{\s*\[data-theme\] \.sidebar \{ position: fixed; \}\s*\}/);
    expect(mystic).not.toMatch(/\[data-theme\] \.sidebar \{\s*position: relative;/);
    expect(layout).toMatch(/\.sidebar \{\s*position: relative;/);
  });

  it('lets the greeting wrap at phone widths instead of clipping', () => {
    expect(unique).toMatch(/\.welcome-title \{[\s\S]*?overflow-wrap: anywhere;/);
    expect(unique).toMatch(/@media \(max-width: 520px\) \{[\s\S]*?\.welcome-title \{[\s\S]*?font-size: clamp\(1\.6rem, 7\.8vw, 2\.2rem\)/);
    expect(luxury).toMatch(/@media \(max-width: 520px\) \{[\s\S]*?\.welcome-title \{ letter-spacing: \.01em; overflow-wrap: anywhere; \}/);
    expect(base).toContain('overflow-x: hidden');
  });

  it('keeps the dock clear of the composer and every control reachable', () => {
    expect(luxury).toContain('.main { padding-bottom: calc(64px + env(safe-area-inset-bottom)); }');
    expect(worlds).toContain('.composer-wrap { padding-bottom: calc(16px + env(safe-area-inset-bottom)); }');
    expect(unique).toContain('.composer-wrap { width: min(100%, 980px); min-width: 0; margin-inline: auto; }');
    expect(unique).toContain('.composer-bar .model-select:not(.agent-select) { display: none; }');
    expect(luxury).toMatch(/@media \(max-width: 380px\) \{[\s\S]*?\.composer-bar \.icon-btn, \.composer-bar \.orb \{ width: 36px; height: 36px; \}/);
  });
});
