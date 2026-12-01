import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import TopBar from './components/TopBar.jsx';
import Notifications from './components/Notifications.jsx';
import InstallApp from './components/InstallApp.jsx';
import ContextPanel from './components/ContextPanel.jsx';
import MobileNav from './components/MobileNav.jsx';
import Home from './pages/Home.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ThemeBackground from './components/ThemeBackground.jsx';
const SearchChats = lazy(() => import('./pages/SearchChats.jsx'));
const Explore = lazy(() => import('./pages/Explore.jsx'));
const Agents = lazy(() => import('./pages/Agents.jsx'));
const Projects = lazy(() => import('./pages/Projects.jsx'));
const SoftwareStudio = lazy(() => import('./pages/SoftwareStudio.jsx'));
const BackendBuilder = lazy(() => import('./pages/BackendBuilder.jsx'));
const Marketplace = lazy(() => import('./pages/Marketplace.jsx'));
const ImageStudio = lazy(() => import('./pages/ImageStudio.jsx'));
const CyberLab = lazy(() => import('./pages/CyberLab.jsx'));
const Business = lazy(() => import('./pages/Business.jsx'));
const Library = lazy(() => import('./pages/Library.jsx'));
const Saved = lazy(() => import('./pages/Saved.jsx'));
const History = lazy(() => import('./pages/History.jsx'));
const Skills = lazy(() => import('./pages/Skills.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));
const OwnerAdmin = lazy(() => import('./pages/OwnerAdmin.jsx'));
const Themes = lazy(() => import('./pages/Themes.jsx'));
import { PAGE_TITLES, MODELS } from './data/navigation.js';
import { refreshCustomSkills } from './services/customSkillService.js';
import { AuthGate } from './components/AuthPanel.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { useEdgeSwipe } from './hooks/useEdgeSwipe.js';
import { loadAppearance, applyAppearance } from './services/appearanceService.js';

function useHashRoute() {
  const [hash, setHash] = useState(() => location.hash || '#/home');
  useEffect(() => {
    const on = () => setHash(location.hash || '#/home');
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  const route = hash.replace(/^#\/?/, '').split('?')[0] || 'home';
  // Backward-compatible links from the old conversation-first home route.
  if (route === 'home' && /(?:\?|&)chat=/.test(hash)) return 'chat';
  return route;
}

const isMobile = () => typeof matchMedia === 'function' && matchMedia('(max-width: 1279px)').matches;

function AppContent() {
  const route = useHashRoute();

  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('aether.sidebar') === 'collapsed');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [model, setModel] = useState(() => {
    try {
      const saved = localStorage.getItem('aether.model');
      return MODELS.includes(saved) ? saved : MODELS[0];
    } catch { return MODELS[0]; }
  });
  const [chatKey, setChatKey] = useState(0);
  const [initialPrompt, setInitialPrompt] = useState('');
  const [inspectorOpen, setInspectorOpen] = useState(() => localStorage.getItem('aether.inspector') === '1');
  const [sessionContext, setSessionContext] = useState(null);
  const [appearance, setAppearance] = useState(loadAppearance);

  useEffect(() => { setAppearance(applyAppearance(loadAppearance())); }, []);
  useEffect(() => {
    const onAppearance = (event) => setAppearance(applyAppearance(event.detail || loadAppearance()));
    window.addEventListener('aether:appearance', onAppearance);
    return () => window.removeEventListener('aether:appearance', onAppearance);
  }, []);

  // Cursor-following spotlight for arcane cards (real pointer position).
  useEffect(() => {
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const onMove = (event) => {
      const card = event.target?.closest?.('.card, .capability-card, .prompt-card');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--spot-x', `${event.clientX - rect.left}px`);
      card.style.setProperty('--spot-y', `${event.clientY - rect.top}px`);
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    return () => document.removeEventListener('pointermove', onMove);
  }, []);

  // Live context published by the active chat (real session state only).
  useEffect(() => {
    const onContext = (event) => setSessionContext(event?.detail || null);
    window.addEventListener('aether:context', onContext);
    return () => window.removeEventListener('aether:context', onContext);
  }, []);

  // Warm the custom-skill cache so chat selection includes the user's skills
  // without waiting for the Skills page to be opened.
  useEffect(() => { refreshCustomSkills(); }, []);
  useEffect(() => { try { localStorage.setItem('aether.inspector', inspectorOpen ? '1' : '0'); } catch {} }, [inspectorOpen]);

  useEffect(() => { try { localStorage.setItem('aether.model', model); } catch {} }, [model]);
  useEffect(() => { localStorage.setItem('aether.sidebar', collapsed ? 'collapsed' : 'expanded'); }, [collapsed]);

  useEffect(() => {
    const onEscape = (event) => {
      if (event.key !== 'Escape') return;
      setMobileOpen(false);
      setInspectorOpen(false);
    };
    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
  }, []);

  const go = useCallback((item) => {
    setMobileOpen(false);
    if (item.action === 'new-chat') { setInitialPrompt(''); setChatKey((k) => k + 1); location.hash = '#/chat'; return; }
    location.hash = '#/' + (item.route || 'home');
  }, []);

  const newChat = useCallback(() => { setInitialPrompt(''); setChatKey((k) => k + 1); setMobileOpen(false); location.hash = '#/chat'; }, []);
  const startChatWithPrompt = useCallback((prompt) => { setInitialPrompt(String(prompt || '')); setChatKey((k) => k + 1); setMobileOpen(false); location.hash = '#/chat'; }, []);
  const consumeInitialPrompt = useCallback(() => setInitialPrompt(''), []);
  const toggleSidebar = useCallback(() => { if (isMobile()) setMobileOpen((o) => !o); else setCollapsed((c) => !c); }, []);
  const toggleSidebarCollapse = useCallback(() => setCollapsed((c) => !c), []);
  const toggleInspector = useCallback(() => setInspectorOpen((o) => !o), []);
  const openInspector = useCallback(() => setInspectorOpen(true), []);
  const closeInspector = useCallback(() => setInspectorOpen(false), []);
  const isLeftOpen = useCallback(() => mobileOpen || !collapsed, []);
  const isRightOpen = useCallback(() => inspectorOpen, []);

  useEdgeSwipe({
    leftEdgeSwipe: appearance.leftEdgeSwipe,
    rightEdgeSwipe: appearance.rightEdgeSwipe,
    edgeWidth: appearance.edgeWidth,
    swipeSensitivity: appearance.swipeSensitivity,
    hapticFeedback: appearance.hapticFeedback,
    soundFeedback: appearance.soundFeedback,
    onOpenLeft: () => { if (isMobile()) setMobileOpen(true); else setCollapsed(false); },
    onCloseLeft: () => { if (isMobile()) setMobileOpen(false); else setCollapsed(true); },
    onOpenRight: openInspector,
    onCloseRight: closeInspector,
    isLeftOpen,
    isRightOpen,
  });
  const selectAgent = useCallback((agentId) => {
    window.dispatchEvent(new CustomEvent('aether:agent-select', { detail: { agentId } }));
  }, []);

  const title = PAGE_TITLES[route] || 'Home';

  function renderPage() {
    switch (route) {
      case 'home': return <Dashboard onStartChat={startChatWithPrompt} />;
      case 'chat': return <Home key={chatKey} model={model} onModelChange={setModel} initialPrompt={initialPrompt} onPromptConsumed={consumeInitialPrompt} />;
      case 'search-chats': return <SearchChats />;
      case 'explore': return <Explore />;
      case 'agents': return <Agents />;
      case 'projects': return <Projects />;
      case 'software-studio': return <SoftwareStudio mode="software" />;
      case 'website-builder': return <SoftwareStudio mode="website" />;
      case 'app-builder': return <SoftwareStudio mode="app" />;
      case 'backend-builder': return <BackendBuilder />;
      case 'marketplace': return <Marketplace />;
      case 'image-studio': return <ImageStudio />;
      case 'cyber-lab': return <CyberLab />;
      case 'business': return <Business />;
      case 'library': return <Library />;
      case 'saved': return <Saved />;
      case 'history': return <History />;
      case 'skills': return <Skills />;
      case 'owner-admin': return <OwnerAdmin />;
      case 'themes': return <Themes />;
      case 'settings': return <Settings model={model} onModelChange={setModel} />;
      default: return <Dashboard onStartChat={startChatWithPrompt} />;
    }
  }

  return (
    <div className={`app ${collapsed ? 'sidebar-collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''} ${inspectorOpen ? 'inspector-open' : ''} ${appearance.pushVsOverlay === 'push' ? 'push-mode' : ''}`} data-launcher={appearance.launcherKind || 'classic'} data-route={route}>
      <ThemeBackground appearance={appearance} />
      <Sidebar activeRoute={route} onNavigate={go} collapsed={collapsed} onToggleCollapse={toggleSidebarCollapse} onNewChat={newChat} />
      {mobileOpen ? <button className="scrim" aria-label="Close menu" onClick={() => setMobileOpen(false)} /> : null}

      <main className="main">
        <TopBar
          title={title}
          onToggleSidebar={toggleSidebar}
          model={model}
          onModelChange={setModel}
          showModel={route === 'chat'}
          onNavigate={go}
          onNewChat={newChat}
          onToggleInspector={toggleInspector}
          inspectorOpen={inspectorOpen}
        />
        <ErrorBoundary>
          <Suspense fallback={<div className="content" style={{ display: 'grid', placeItems: 'center', minHeight: '40vh' }}>Loading…</div>}>
            {route === 'home' ? renderPage() : <div className="content">{renderPage()}</div>}
          </Suspense>
        </ErrorBoundary>
      </main>
      <ContextPanel open={inspectorOpen} onClose={toggleInspector} context={sessionContext} onAgentSelect={selectAgent} />
      <MobileNav activeRoute={route} onNavigate={go} onNewChat={newChat} />
      <Notifications />
      <InstallApp />
    </div>
  );
}


export default function App() {
  return <AuthGate><AppContent /></AuthGate>;
}
