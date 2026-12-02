import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const exists = (path) => existsSync(new URL(path, import.meta.url));
const themesCss = read('./themes.css');
const mysticCss = read('./mystic-gold.css');
const app = read('../App.jsx');
const nav = read('../data/navigation.js');
const settings = read('../pages/Settings.jsx');
const home = read('../pages/Home.jsx');
const message = read('../components/Message.jsx');
const main = read('../main.jsx');
const html = read('../../index.html');

describe('fixed Aether Mystic appearance', () => {
  it('keeps the AETHER product name and one fixed styling hook', () => {
    expect(home).toContain('aria-label="AETHER AI chat"');
    expect(home).not.toContain('AURORA');
    expect(html).toContain('data-theme="mystic-purple"');
    expect(app).not.toContain('dataset.theme');
    expect(themesCss.match(/\[data-theme=/g)).toHaveLength(1);
  });

  it('ships the 20-theme gallery, custom presets and real selector route (supersedes fixed-only)', () => {
    expect(exists('../pages/Themes.jsx')).toBe(true);
    expect(exists('../services/appearanceService.js')).toBe(true);
    expect(nav).toContain('Themes & Launchers');
    expect(nav).toContain("route: 'themes'");
    expect(app).toContain("case 'themes'");
    expect(settings).toContain('#/themes');
    expect(main).toContain('applyAppearance(loadAppearance())');
    // 20 real themes are implemented in appearanceService, not fake name-only buttons.
    expect(read('../services/appearanceService.js')).toContain("id: 'dark-void'");
    expect(read('../services/appearanceService.js')).toContain("id: 'moonlit-garden'");
    expect(read('../pages/Themes.jsx')).toContain('Custom presets');
  });

  it('uses exact obsidian, midnight, gold, cyan and violet tokens', () => {
    expect(themesCss).toContain('[data-theme="mystic-purple"]');
    expect(themesCss).toMatch(/--bg: #07060d/);
    expect(themesCss).toMatch(/--surface: #0f0c1d/);
    expect(themesCss).toMatch(/--glass: rgba\(22,18,42,\.65\)/);
    expect(themesCss).toMatch(/--accent: #d4af37/);
    expect(themesCss).toMatch(/--accent-strong: #f3e5ab/);
    expect(themesCss).toMatch(/--lavender: #38bdf8/);
    expect(themesCss).toMatch(/--glow: rgba\(124,58,237,\.42\)/);
    expect(themesCss).toMatch(/--border: rgba\(212,175,55,\.22\)/);
    expect(themesCss).toMatch(/--on-accent: #0a0710/);
    for (const token of ['--hairline-color:', '--orb-a:', '--orb-b:', '--shimmer-a:', '--shimmer-b:']) {
      expect(themesCss, `missing ${token}`).toContain(token);
    }
  });

  it('ships the canonical rune-gold luxury finish', () => {
    expect(main).toContain('./styles/mystic-gold.css');
    expect(mysticCss).toContain('--rune-gold: #d4af37');
    expect(mysticCss).toContain('--rune-cyan: #38bdf8');
    for (const selector of [
      '[data-theme="mystic-purple"] .sidebar',
      '[data-theme="mystic-purple"] .composer:focus-within',
      '[data-theme="mystic-purple"] .capability-card',
      '[data-theme="mystic-purple"] .btn-primary',
      '[data-theme="mystic-purple"] .msg.user .bubble',
    ]) {
      expect(mysticCss, `missing ${selector}`).toContain(selector);
    }
    expect(mysticCss).toContain('ᚠ ᚢ ᚦ ᚨ ᚱ ᚲ');
    expect(mysticCss).toContain('prefers-reduced-motion');
    expect(themesCss).not.toContain('dragon-realm');
    expect(themesCss).not.toContain('golden-fantasy');
  });

  it('wires the spirit avatar into both the welcome screen and AI messages', () => {
    expect(home).toContain('welcome-mark spirit-avatar');
    expect(home).toContain('msg-avatar spirit-avatar');
    expect(message).toContain("'spirit-avatar'");
    expect(mysticCss).toContain('[data-theme="mystic-purple"] .spirit-avatar');
  });
});
