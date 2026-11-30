import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME, THEMES } from '../data/themes.js';
import { areAllDistinct } from '../lib/themeUtils.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const themesCss = read('./themes.css');
const mysticCss = read('./mystic-gold.css');
const home = read('../pages/Home.jsx');
const message = read('../components/Message.jsx');
const main = read('../main.jsx');

describe('Aether Mystic signature theme', () => {
  it('keeps AETHER as the product and the default theme id stable', () => {
    expect(DEFAULT_THEME).toBe('mystic-purple');
    expect(home).toContain('AETHER AI welcome');
    expect(home).not.toContain('AURORA');
    const preset = THEMES.find((t) => t.id === DEFAULT_THEME);
    expect(preset.name).toBe('Aether Mystic');
    expect(areAllDistinct(THEMES)).toBe(true);
  });

  it('uses obsidian midnight glass with gold accents in the default palette', () => {
    expect(themesCss).toContain('[data-theme="mystic-purple"]');
    expect(themesCss).toMatch(/--bg: #07060d/);
    expect(themesCss).toMatch(/--accent: #d4af37/);
    expect(themesCss).toMatch(/--border: rgba\(212,175,55,\.22\)/);
    expect(themesCss).toMatch(/--on-accent: #0a0710/);
  });

  it('ships the canonical rune-gold finish for the default theme inside the shared luxury system', () => {
    expect(main).toContain("./styles/mystic-gold.css");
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
    // Other presets inherit the shared [data-theme] craft, not these canonical overrides.
    expect(mysticCss).not.toContain('[data-theme="dragon-realm"]');
    expect(mysticCss).not.toContain('[data-theme="golden-fantasy"]');
  });

  it('wires the spirit avatar into both the welcome screen and AI messages', () => {
    expect(home).toContain('welcome-mark spirit-avatar');
    expect(home).toContain('msg-avatar spirit-avatar');
    expect(message).toContain("'spirit-avatar'");
    expect(mysticCss).toContain('[data-theme="mystic-purple"] .spirit-avatar');
  });
});
