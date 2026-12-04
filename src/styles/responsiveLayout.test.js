import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const css = read('./responsive-layout.css');
const main = read('../main.jsx');
const app = read('../App.jsx');
const chatInput = read('../components/ChatInput.jsx');
const contextPanel = read('../components/ContextPanel.jsx');
const mobileNav = read('../components/MobileNav.jsx');
const dashboard = read('../pages/Dashboard.jsx');
const themeBackground = read('../components/ThemeBackground.jsx');
const themeBackgroundCss = read('./theme-background.css');
const appearanceCss = read('./appearance.css');
const themesPage = read('../pages/Themes.jsx');
const navigation = read('../data/navigation.js');
const dropdown = read('../components/Dropdown.jsx');
const sidebar = read('../components/Sidebar.jsx');

describe('responsive layout + accessibility regression', () => {
  it('loads hardening without replacing any existing design/stylesheet', () => {
    expect(main).toContain('./styles/responsive-layout.css');
    expect(main).toContain('./styles/theme-background.css');
    expect(main).toContain('./styles/dashboard.css');
    for (const existing of ['luxury-system.css', 'mystic-gold.css', 'theme-worlds.css', 'appearance.css', 'launchers.css']) expect(main).toContain(existing);
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}|rgba\(|rgb\(/); // no palette changes
  });

  it('supports desktop/tablet/mobile/narrow viewports and safe areas', () => {
    expect(css).toContain('@media (min-width:1280px)');
    expect(css).toContain('@media (max-width:1279px)');
    expect(css).toContain('@media (min-width:768px) and (max-width:1279px)');
    expect(css).toContain('@media (max-width:767px)');
    expect(css).toContain('@media (max-width:1279px)');
    expect(css).toContain('@media (max-width:480px)');
    expect(css).toContain('env(safe-area-inset-bottom)');
    expect(css).toContain('env(safe-area-inset-left)');
    expect(css).toContain('env(safe-area-inset-right)');
    expect(css).toContain('overflow-x:clip');
    expect(css).toContain('min-width:0');
    expect(css).toContain('max-width:100%');
  });

  it('keeps sidebars, context panel, topbar, composer and controls aligned', () => {
    expect(css).toContain('width:320px');
    expect(css).toContain('.composer-wrap');
    expect(css).toContain('.composer-bar');
    expect(css).toContain('.topbar');
    expect(css).toContain('.context-panel');
    expect(css).toContain('.mobile-nav');
    expect(css).toContain('min-height:44px');
    expect(css).toContain('min-width:44px');
  });

  it('opens the phone sidebar as a compact drawer above the backdrop', () => {
    expect(css).toMatch(/\.app\.mobile-open \.sidebar \{[\s\S]*?width:\s*min\(86vw,\s*320px\);[\s\S]*?max-width:\s*min\(86vw,\s*320px\);/);
    expect(css).toContain('.sidebar { z-index: 70; pointer-events: auto; }');
    expect(css).toContain('.scrim { z-index: 60; }');
    expect(css).not.toMatch(/\.app\.mobile-open \.sidebar \{[\s\S]*?width:100vw;[\s\S]*?max-width:100vw;/);
    expect(css).toMatch(/\.app\.mobile-open \.context-panel \{ display:\s*none; \}/);
  });

  it('preserves touch, mouse and keyboard behavior', () => {
    expect(app).toContain("event.key !== 'Escape'");
    expect(app).toContain("setMobileOpen(false);\n      setInspectorOpen(false);");
    expect(chatInput).toContain("e.key === 'Enter'");
    expect(chatInput).toContain('aria-label="Attach file"');
    expect(chatInput).toContain('aria-label="Image generation"');
    expect(chatInput).toContain('aria-label="Web search"');
    expect(chatInput).toContain('aria-label="Voice input"');
    expect(chatInput).toContain('aria-label="Send"');
    expect(dropdown).toContain("e.key === 'Escape'");
    expect(dropdown).toContain('aria-expanded');
    expect(dropdown).toContain('aria-haspopup');
    expect(sidebar).toContain('aria-label="Pin conversation"');
    expect(sidebar).toContain('aria-label="Delete conversation"');
    expect(contextPanel).toContain('inert={!open}');
    expect(contextPanel).toContain('aria-hidden={!open}');
    expect(mobileNav).toContain('aria-current');
    expect(dashboard).toContain('listProjects');
    expect(dashboard).toContain('listConversations');
    expect(dashboard).toContain('listLibraryItems');
    expect(themeBackground).toContain('loading="eager"');
    expect(themeBackground).toContain('THEME_ARTWORK[theme.id]');
    for (const route of ['website-builder', 'app-builder', 'backend-builder', 'marketplace']) expect(navigation).toContain(route);
    expect(css).toContain('@media (hover:none)');
    expect(css).toContain(':focus-visible');
  });

  it('uses a full-screen chat shell on Home and Chat, with the composer above safe areas', () => {
    expect(app).toContain('data-route={route}');
    expect(app).toContain("case 'home':");
    expect(app).toContain("case 'chat': return <Home");
    expect(app).not.toContain('<MobileNav');
    expect(css).toContain(':is(.app[data-route="chat"], .app[data-route="home"]) .mobile-nav { display:none');
    expect(css).toContain(':is(.app[data-route="chat"], .app[data-route="home"]) .main { padding-bottom:0');
    expect(css).toContain(':is(.app[data-route="chat"], .app[data-route="home"]) .topbar-title { display:none');
    expect(css).toContain('.app[data-route="home"] .welcome-shell');
    expect(css).toContain('env(safe-area-inset-bottom)');
  });

  it('renders artwork-led theme previews and keeps the active wallpaper visible', () => {
    expect(themesPage).toContain('THEME_ARTWORK[t.id]');
    expect(themesPage).toContain('theme-mode-filters');
    expect(appearanceCss).toContain('.theme-art-preview');
    expect(appearanceCss).toContain('grid-template-columns:repeat(2,minmax(0,1fr))');
    expect(themeBackgroundCss).toContain('opacity:.30');
    expect(themeBackgroundCss).toContain('object-fit:cover');
  });

  it('keeps Home chat-only and places every workspace option in the sidebar', () => {
    const home = read('../pages/Home.jsx');
    expect(app).toContain("lazy(() => import('./pages/Dashboard.jsx'))");
    expect(app).toContain("case 'dashboard': return <Dashboard onStartChat={startChatWithPrompt} />;");
    expect(home).toContain('How can I help you today?');
    expect(home).not.toContain('quickPrompts');
    expect(home).not.toContain('prompt-grid');
    expect(navigation).toContain("label: 'Home'");
    expect(navigation).toContain("label: 'Explore Tools'");
    expect(sidebar).toContain('sidebar-primary-nav');
  });

  it('respects reduced motion and does not fake unsupported layouts', () => {
    expect(css).toContain('@media (prefers-reduced-motion:reduce)');
    expect(contextPanel).toContain('Tool execution logs appear only when a real tool runs');
    expect(mobileNav).not.toMatch(/fake|mock/i);
  });
});
