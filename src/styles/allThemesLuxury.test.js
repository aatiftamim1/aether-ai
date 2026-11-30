import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME, THEMES } from '../data/themes.js';
import { areAllDistinct } from '../lib/themeUtils.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const themesCss = read('./themes.css');
const worldsCss = read('./theme-worlds.css');
const signatureCss = read('./mystic-gold.css');
const luxuryCss = read('./luxury-system.css');
const core = THEMES.filter((t) => !t.inspired);

describe('all-theme luxury fantasy finish', () => {
  it('keeps the 20 core presets distinct while adding one extra preset', () => {
    expect(core).toHaveLength(20);
    expect(THEMES).toHaveLength(21);
    expect(areAllDistinct(THEMES)).toBe(true);
    expect(DEFAULT_THEME).toBe('mystic-purple');
  });

  it('gives every preset the shared glass/hairline/orb/shimmer variables', () => {
    for (const theme of THEMES) {
      const block = themesCss.match(new RegExp(`\\[data-theme="${theme.id}"\\]\\s*\\{([^}]*)\\}`));
      expect(block, `missing CSS block for ${theme.id}`).toBeTruthy();
      const vars = block[1];
      for (const token of ['--glass:', '--hairline-color:', '--orb-a:', '--orb-b:', '--shimmer-a:', '--shimmer-b:', '--on-accent:']) {
        expect(vars, `${theme.id} missing ${token}`).toContain(token);
      }
      expect(worldsCss, `missing world for ${theme.id}`).toContain(`[data-theme="${theme.id}"]`);
    }
  });

  it('applies the rune-glass craft to every themed app surface, not only the default', () => {
    for (const selector of [
      '[data-theme] .card',
      '[data-theme] .composer',
      '[data-theme] .sidebar',
      '[data-theme] .capability-card',
      '[data-theme] .btn-primary',
      '[data-theme] .msg.user .bubble',
      '[data-theme] .welcome-title',
      '[data-theme] .spirit-avatar',
    ]) {
      expect(signatureCss, `missing shared signature rule ${selector}`).toContain(selector);
    }
    expect(signatureCss).toContain('ᚠ ᚢ ᚦ ᚨ ᚱ ᚲ');
    expect(signatureCss).not.toContain('Additive only: the other 19 presets stay untouched');
  });

  it('uses theme-owned tokens in the shared luxury layer', () => {
    expect(luxuryCss).not.toContain('[data-theme="mystic-purple"] .card');
    expect(luxuryCss).toContain('[data-theme] .card,');
    expect(luxuryCss).toContain('color-mix(in srgb, var(--accent) 13%, transparent)');
    expect(luxuryCss).toContain('var(--orb-a, var(--ethereal-cyan))');
    expect(luxuryCss).toContain('color: var(--text, var(--text-primary))');
    expect(luxuryCss).not.toContain('var(--celestial-gold-deep)');
    expect(luxuryCss).not.toContain('background: rgba(15, 12, 29, 0.96)');
  });
});
