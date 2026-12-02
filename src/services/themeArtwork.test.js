
import { describe, expect, it } from 'vitest';
import { THEMES } from './appearanceService.js';
import { THEME_ARTWORK } from '../data/themeArtwork.js';

describe('theme artwork registry', () => {
  it('provides an individually authored artwork asset for every built-in theme', () => {
    expect(Object.keys(THEME_ARTWORK)).toHaveLength(THEMES.length);
    for (const theme of THEMES) {
      expect(THEME_ARTWORK[theme.id]).toBe(`/theme-artwork/${theme.id}.svg`);
    }
    expect(new Set(Object.values(THEME_ARTWORK)).size).toBe(THEMES.length);
  });
});
