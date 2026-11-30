import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

const home = read('../pages/Home.jsx');
const composer = read('./ChatInput.jsx');
const dropdown = read('./Dropdown.jsx');
const sidebar = read('./Sidebar.jsx');
const css = read('../styles/aether-unique.css');

describe('chat-first UI wiring', () => {
  it('drives welcome actions through the composer ref, not DOM selector hacks', () => {
    expect(home).toContain('composerRef = useRef(null)');
    expect(home).toContain('composerRef.current?.focusComposer()');
    expect(home).toContain('composerRef.current?.setImageModeEnabled(true)');
    expect(home).toContain('composerRef.current?.setWebSearchEnabled(true)');
    expect(home).toContain('composerRef.current?.openAttachments()');
    expect(home).toContain('composerRef.current?.startVoice()');
    expect(home).toContain('composerRef.current?.openAgentSelector()');
    expect(home).not.toContain("document.querySelector('[data-tip");
    expect(home).not.toContain("document.querySelector('[aria-label=");
  });

  it('exposes real imperative composer actions', () => {
    expect(composer).toContain('useImperativeHandle');
    for (const method of [
      'focusComposer', 'setImageModeEnabled', 'setWebSearchEnabled',
      'openAttachments', 'startVoice', 'openAgentSelector',
    ]) {
      expect(composer, `missing ${method}`).toContain(method);
    }
    expect(dropdown).toContain('openSignal');
  });

  it('does not show a dead upgrade button in the sidebar', () => {
    expect(sidebar).not.toContain('Upgrade plan');
  });

  it('ships the focused welcome stylesheet with mobile safeguards', () => {
    expect(css).toContain('.welcome-title');
    expect(css).toContain('.capability-card');
    expect(css).toContain('env(safe-area-inset-bottom)');
    expect(css).toContain('@media (hover: none)');
  });
});
