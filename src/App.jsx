import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import TopBar from './components/TopBar.jsx';
import Notifications from './components/Notifications.jsx';
import InstallApp from './components/InstallApp.jsx';
import Home from './pages/Home.jsx';
const SearchChats = lazy(() => import('./pages/SearchChats.jsx'));
const Explore = lazy(() => import('./pages/Explore.jsx'));
const Agents = lazy(() => import('./pages/Agents.jsx'));
const Projects = lazy(() => import('./pages/Projects.jsx'));
const SoftwareStudio = lazy(() => import('./pages/SoftwareStudio.jsx'));
const Business = lazy(() => import('./pages/Business.jsx'));
const CyberLab = lazy(() => import('./pages/CyberLab.jsx'));
const ImageStudio = lazy(() => import('./pages/ImageStudio.jsx'));
const Library = lazy(() => import('./pages/Library.jsx'));
const History = lazy(() => import('./pages/History.jsx'));
const Saved = lazy(() => import('./pages/Saved.jsx'));
const Themes = lazy(() => import('./pages/Themes.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));
const OwnerAdmin = lazy(() => import('./pages/OwnerAdmin.jsx'));
import { PAGE_TITLES, MODELS } from './data/navigation.js';
import { DEFAULT_THEME, THEMES } from './data/themes.js';
import { pickRandom, customThemeCss } from './lib/themeUtils.js';
import { AuthGate } from './components/AuthPanel.jsx';

function useHashRoute() {
  const [hash, setHash] = useState(() => location.hash || '#/home');
  useEffect(() => {
    const on = () => setHash(location.hash || '#/home');
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return (hash.replace(/^#\/?/, '').split('?')[0] || 'home');
}

const isMobile = () => typeof matchMedia === 'function' && matchMedia('(max-width: 880px)').matches;

function loadJSON(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}

function AppContent() {
  const route = useHashRoute();

  // custom (user-made) themes — additive; built-in exactly-20 stay untouched
  const [customThemes, setCustomThemes] = useState(() => loadJSON('aether.customThemes', []));
  // "har bar alag": pick a random theme each time when enabled
  const [randomEachTime, setRandomEachTime] = useState(() => localStorage.getItem('aether.random') === '1');

  const [theme, setTheme] = useState(() => localStorage.getItem('aether.theme') || DEFAULT_THEME);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('aether.sidebar') === 'collapsed');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [model, setModel] = useState(() => {
    try {
      const saved = localStorage.getItem('aether.model');
      return MODELS.includes(saved) ? saved : MODELS[0];
    } catch { return MODELS[0]; }
  });
  const [chatKey, setChatKey] = useState(0);

  const allThemes = useMemo(() => [...THEMES, ...customThemes], [customThemes]);

  // on first mount, honor "random each time"
  useEffect(() => {
    if (localStorage.getItem('aether.random') === '1') {
      const pool = [...THEMES, ...loadJSON('aether.customThemes', [])];
      if (pool.length) setTheme(pickRandom(pool).id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // apply + persist
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    if (!randomEachTime) localStorage.setItem('aether.theme', theme);
  }, [theme, randomEachTime]);

  useEffect(() => { try { localStorage.setItem('aether.model', model); } catch {} }, [model]);
  useEffect(() => { localStorage.setItem('aether.sidebar', collapsed ? 'collapsed' : 'expanded'); }, [collapsed]);
  useEffect(() => { localStorage.setItem('aether.random', randomEachTime ? '1' : '0'); }, [randomEachTime]);
  useEffect(() => { localStorage.setItem('aether.customThemes', JSON.stringify(customThemes)); }, [customThemes]);

  // inject custom-theme CSS
  useEffect(() => {
    let el = document.getElementById('aether-custom-themes');
    if (!el) { el = document.createElement('style'); el.id = 'aether-custom-themes'; document.head.appendChild(el); }
    el.textContent = customThemes.map(customThemeCss).join('\n');
  }, [customThemes]);

  const applyTheme = useCallback((id) => setTheme(id), []);
  const shuffleTheme = useCallback(() => {
    const pool = [...THEMES, ...customThemes];
    const current = pool.filter((t) => t.id !== theme);
    setTheme(pickRandom(current.length ? current : pool).id);
  }, [customThemes, theme]);

  const addCustomTheme = useCallback((t) => {
    setCustomThemes((list) => [...list.filter((x) => x.id !== t.id), t]);
    setTheme(t.id);
  }, []);
  const removeCustomTheme = useCallback((id) => {
    setCustomThemes((list) => list.filter((x) => x.id !== id));
    setTheme((cur) => (cur === id ? DEFAULT_THEME : cur));
  }, []);

  const go = useCallback((item) => {
    setMobileOpen(false);
    if (item.action === 'new-chat') { setChatKey((k) => k + 1); location.hash = '#/home'; return; }
    location.hash = '#/' + (item.route || 'home');
  }, []);

  const newChat = useCallback(() => { setChatKey((k) => k + 1); setMobileOpen(false); location.hash = '#/home'; }, []);
  const toggleSidebar = useCallback(() => { if (isMobile()) setMobileOpen((o) => !o); else setCollapsed((c) => !c); }, []);
  const toggleSidebarCollapse = useCallback(() => setCollapsed((c) => !c), []);

  const title = PAGE_TITLES[route] || 'Home';

  function renderPage() {
    switch (route) {
      case 'home': return <Home key={chatKey} model={model} onModelChange={setModel} />;
      case 'search-chats': return <SearchChats />;
      case 'explore': return <Explore />;
      case 'agents': return <Agents />;
      case 'projects': return <Projects />;
      case 'software-studio': return <SoftwareStudio />;
      case 'business': return <Business />;
      case 'cyber-lab': return <CyberLab />;
      case 'image-studio': return <ImageStudio />;
      case 'library': return <Library />;
      case 'history': return <History />;
      case 'saved': return <Saved />;
      case 'themes':
        return (
          <Themes
            theme={theme}
            onThemeChange={applyTheme}
            customThemes={customThemes}
            onAddCustom={addCustomTheme}
            onRemoveCustom={removeCustomTheme}
            randomEachTime={randomEachTime}
            onRandomEachTimeChange={setRandomEachTime}
            onShuffle={shuffleTheme}
            totalThemes={allThemes.length}
          />
        );
      case 'owner-admin': return <OwnerAdmin />;
      case 'settings': return <Settings theme={theme} onThemeChange={applyTheme} model={model} onModelChange={setModel} />;
      default: return <Home key={chatKey} model={model} onModelChange={setModel} />;
    }
  }

  return (
    <div className={`app ${collapsed ? 'sidebar-collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
      <Sidebar activeRoute={route} onNavigate={go} collapsed={collapsed} onToggleCollapse={toggleSidebarCollapse} onNewChat={newChat} />
      {mobileOpen ? <button className="scrim" aria-label="Close menu" onClick={() => setMobileOpen(false)} /> : null}

      <main className="main">
        <TopBar title={title} onToggleSidebar={toggleSidebar} model={model} onModelChange={setModel} showModel={route === 'home'} />
        <Suspense fallback={<div className="content" style={{ display: 'grid', placeItems: 'center', minHeight: '40vh' }}>Loading…</div>}>
          {route === 'home' ? renderPage() : <div className="content">{renderPage()}</div>}
        </Suspense>
      </main>
      <Notifications />
      <InstallApp />
    </div>
  );
}


export default function App() {
  return <AuthGate><AppContent /></AuthGate>;
}
