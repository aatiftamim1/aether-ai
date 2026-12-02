import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('./responsive-layout.css', import.meta.url), 'utf8');

describe('mobile sidebar scroll and drawer styles', () => {
  it('keeps the menu list as a touch-scrollable flex region', () => {
    expect(css).toContain('.side-scroll {');
    expect(css).toContain('flex: 1 1 0%;');
    expect(css).toContain('min-height: 0;');
    expect(css).toContain('overflow-y: auto;');
    expect(css).toContain('touch-action: pan-y;');
  });

  it('places the open compact drawer above the scrim', () => {
    expect(css).toContain('.app.mobile-open .sidebar {');
    expect(css).toContain('z-index: 70');
    expect(css).toContain('.scrim { z-index: 60; }');
    expect(css).toMatch(/width:\s*min\(86vw,\s*320px\);/);
    expect(css).toContain('transform: translateX(0);');
    expect(css).not.toContain('width: 100vw;');
  });
});
