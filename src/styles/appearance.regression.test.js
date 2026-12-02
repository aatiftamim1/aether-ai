import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('./appearance.css', import.meta.url), 'utf8');

describe('appearance reduced-motion styles', () => {
  it('does not apply full-screen positioning to every element', () => {
    expect(css).not.toMatch(/\[data-reduced-motion=["']true["']\]\s*\*(?:\s*,|\s*\{)/);
    expect(css).not.toMatch(/\[data-reduced-motion=["']true["']\]\s*\*\s*,\s*\[data-particle\]/);
  });

  it('limits the particle layer to the app pseudo-element', () => {
    expect(css).toContain('[data-particle] .app::before');
    expect(css).toContain('[data-reduced-motion="true"] .app::before');
    expect(css).toContain('[data-reduced-motion="true"] *::after');
  });
});
