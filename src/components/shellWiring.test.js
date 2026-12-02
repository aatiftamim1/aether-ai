import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { NAVIGATION, PAGE_TITLES, ROUTES } from '../data/navigation.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const app = read('../App.jsx');
const topbar = read('./TopBar.jsx');
const panel = read('./ContextPanel.jsx');
const mobileNav = read('./MobileNav.jsx');
const particles = read('./Particles.jsx');
const home = read('../pages/Home.jsx');
const composer = read('./ChatInput.jsx');
const css = read('../styles/luxury-system.css');
const html = read('../../index.html');

describe('luxury three-pane shell', () => {
  it('routes every visible navigation item to a real page', () => {
    const labels = NAVIGATION.flatMap((n) => (n.children ? n.children.map((c) => c.label) : n.type ? [] : [n.label]));
    for (const label of ['Explore Tools', 'AI Agents', 'Projects', 'Software Studio', 'Image & Media', 'Cyber Lab', 'Business & Earnings', 'Library', 'Saved', 'History']) {
      expect(labels, `missing nav item ${label}`).toContain(label);
    }
    for (const route of ROUTES) expect(PAGE_TITLES[route]).toBeTruthy();
    for (const route of ['explore', 'agents', 'projects', 'software-studio', 'image-studio', 'cyber-lab', 'business', 'library', 'saved', 'history']) {
      expect(app, `missing route ${route}`).toContain(`case '${route}'`);
    }
  });

  it('renders the right inspector from live session context, not invented metrics', () => {
    expect(app).toContain('<ContextPanel');
    expect(app).toContain('aether:context');
    expect(home).toContain("new CustomEvent('aether:context'");
    expect(panel).toContain('onAgentSelect?.(');
    expect(panel).toContain('Copy chat');
    expect(panel).toContain('Copy link');
    expect(panel).toContain('not shown in this build');
    expect(panel).not.toContain('Security Score');
    expect(app).toContain('aether:agent-select');
  });

  it('keeps mobile navigation in the sidebar and uses a full-screen chat shell', () => {
    expect(app).not.toContain('<MobileNav');
    expect(app).toContain('<Sidebar');
    expect(mobileNav).toContain("route: 'home'");
    expect(mobileNav).toContain("route: 'explore'");
    expect(mobileNav).toContain("route: 'saved'");
    expect(mobileNav).toContain("route: 'settings'");
    expect(mobileNav).toContain("action: 'new-chat'");
    expect(css).toContain('@media (min-width: 1280px)');
    expect(css).toContain('@media (min-width: 768px) and (max-width: 1279px)');
    expect(app).toContain("case 'home':");
    expect(app).toContain("case 'chat': return <Home");
  });

  it('uses exact luxury tokens, real fonts and a canvas dust layer', () => {
    for (const token of ['--void-obsidian: #07060d', '--midnight-velvet: #0f0c1d', '--celestial-gold: #d4af37', '--ethereal-cyan: #38bdf8', '--mystic-violet: #7c3aed', '--text-muted: #64748b']) {
      expect(css, `missing ${token}`).toContain(token);
    }
    expect(html).toContain('family=Cinzel');
    expect(html).toContain('family=Plus+Jakarta+Sans');
    expect(html).toContain('family=JetBrains+Mono');
    expect(html).toContain('content="#07060D"');
    expect(particles).toContain('canvas');
    expect(particles).toContain('requestAnimationFrame');
    expect(particles).toContain('prefers-reduced-motion');
    expect(css).toContain('.particles-canvas');
  });

  it('keeps the clean chat composer and its real controls', () => {
    expect(home).toContain('ChatInput ref={composerRef}');
    expect(home).not.toContain('quickPrompts');
    expect(home).not.toContain('prompt-grid');
    expect(home).toContain('thinking={streaming}');
    expect(composer).toContain('setDraft:');
    expect(composer).toContain('orb-core');
    expect(composer).toContain('orb-runes');
    expect(css).toContain('@keyframes aetherShimmer');
    expect(home).toContain('className="spinner"');
    expect(topbar).toContain("action: 'temporary'");
    expect(topbar).toContain('onToggleInspector');
  });
});
