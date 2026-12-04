import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const settings = read('./Settings.jsx');
const css = read('../styles/components.css');

describe('settings persistence and mobile rows', () => {
  it('saves every persisted preference through the merge writer', () => {
    expect(settings).toContain('await mergePreferences(');
    expect(settings).toContain('{ notif, motion, glow, model, provider, enterToSend, temperature },');
    expect(settings).toContain('{ memoryEnabled: memory, userId }');
    expect(settings).toContain('value={provider} onChange={(e) => onProviderChange?.(e.target.value)}');
    expect(settings).toContain('cloudflare-workers-ai');
    expect(settings).toContain('}, [remoteReady, userId, memory, notif, motion, glow, model, provider, enterToSend, temperature]);');
  });

  it('stacks settings labels and controls on narrow phones', () => {
    expect(settings).toContain('className="pref-row"');
    expect(settings).toContain('className="pref-copy"');
    expect(css).toContain('.pref-row { display: flex;');
    expect(css).toMatch(/@media \(max-width: 520px\) \{\s*\.pref-row \{ flex-wrap: wrap; align-items: flex-start; \}/);
  });
});
