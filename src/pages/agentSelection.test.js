import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const home = read('./Home.jsx');
const agents = read('./Agents.jsx');

describe('agent selection wiring', () => {
  it('applies an inspector agent selection to the chat runtime', () => {
    expect(home).toContain("addEventListener('aether:agent-select'");
    expect(home).toContain('getAgent(agentId)');
    expect(home).toContain("localStorage.setItem('aether.selectedAgent'");
  });

  it('opens a real chat from a saved agent', () => {
    expect(agents).toContain("localStorage.setItem('aether.selectedAgent'");
    expect(agents).toContain("window.location.hash = '#/home'");
    expect(agents).toContain('chatWithAgent(a.id)');
    expect(agents).not.toContain('local demo fallback');
  });
});
