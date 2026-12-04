import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import TopBar from './components/TopBar.jsx';
import Notifications from './components/Notifications.jsx';
import InstallApp from './components/InstallApp.jsx';
import ContextPanel from './components/ContextPanel.jsx';
import Home from './pages/Home.jsx';
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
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
import { pullAccountAppearance, queueAppearancePush } from './services/appearanceSync.js';
import { loadPreferences } from './services/userSettings.js';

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

  const [mobileOpen, setMobileOpen] = useState(false);
  const [model, setModel] = useState(() => {
    try {
      const saved = localStorage.getItem('aether.model');
      return MODELS.includes(saved) ? saved : MODELS[0];
    } catch { return MODELS[0]; }
  });
  const [provider, setProvider] = useState(() => {
    try { const saved = localStorage.getItem('aether.provider'); return ['opencode', 'nara-router', 'cloudflare-workers-ai'].includes(saved) ? saved : 'opencode'; }
    catch { return 'opencode'; }
  });
  const [chatKey, setChatKey] = useState(0);
  const [initialPrompt, setInitialPrompt] = useState('');
  const [inspectorOpen, setInspectorOpen] = useState(() => localStorage.getItem('aether.inspector') === '1');
  const [sessionContext, setSessionContext] = useState(null);
  const [appearance, setAppearance] = useState(loadAppearance);

  useEffect(() => {
    setAppearance(applyAppearance(loadAppearance()));
    // AuthGate mounts this only for a signed-in session, so this is a real
    // account preference pull. Failures leave the local theme untouched.
    pullAccountAppearance().catch(() => {});
  }, []);
  useEffect(() => {
    const onAppearance = (event) => {
      const next = applyAppearance(event.detail || loadAppearance());
      setAppearance(next);
      if (event.detail) queueAppearancePush(next);
    };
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
  useEffect(() => { try { localStorage.setItem('aether.provider', provider); } catch {} }, [provider]);
  useEffect(() => {
    let active = true;
    loadPreferences().then(({ preferences }) => {
      const savedProvider = preferences?.provider;
      if (active && ['opencode', 'nara-router', 'cloudflare-workers-ai'].includes(savedProvider)) setProvider(savedProvider);
    }).catch(() => {});
    return () => { active = false; };
  }, []);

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
  const toggleSidebar = useCallback(() => { if (isMobile()) setMobileOpen((o) => !o); }, []);
  const toggleInspector = useCallback(() => setInspectorOpen((o) => !o), []);
  const openInspector = useCallback(() => setInspectorOpen(true), []);
  const closeInspector = useCallback(() => setInspectorOpen(false), []);
  const isRightOpen = useCallback(() => inspectorOpen, []);

  useEdgeSwipe({
    leftEdgeSwipe: appearance.leftEdgeSwipe,
    rightEdgeSwipe: appearance.rightEdgeSwipe,
    edgeWidth: appearance.edgeWidth,
    swipeSensitivity: appearance.swipeSensitivity,
    hapticFeedback: appearance.hapticFeedback,
    soundFeedback: appearance.soundFeedback,
    onOpenLeft: () => { if (isMobile()) setMobileOpen(true); },
    onCloseLeft: () => { if (isMobile()) setMobileOpen(false); },
    onOpenRight: openInspector,
    onCloseRight: closeInspector,
    isRightOpen,
  });
  const selectAgent = useCallback((agentId) => {
    window.dispatchEvent(new CustomEvent('aether:agent-select', { detail: { agentId } }));
  }, []);

  const title = PAGE_TITLES[route] || 'Home';

  function renderPage() {
    switch (route) {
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
      case 'dashboard': return <Dashboard onStartChat={startChatWithPrompt} />;
      case 'history': return <History />;
      case 'skills': return <Skills />;
      case 'owner-admin': return <OwnerAdmin />;
      case 'themes': return <Themes />;
      case 'settings': return <Settings model={model} onModelChange={setModel} provider={provider} onProviderChange={setProvider} />;
      case 'home':
      case 'chat': return <Home key={chatKey} model={model} onModelChange={setModel} provider={provider} initialPrompt={initialPrompt} onPromptConsumed={consumeInitialPrompt} />;
      default: return <Home key={chatKey} model={model} onModelChange={setModel} provider={provider} initialPrompt={initialPrompt} onPromptConsumed={consumeInitialPrompt} />;
    }
  }

  return (
    <div className={`app ${mobileOpen ? 'mobile-open' : ''} ${inspectorOpen ? 'inspector-open' : ''} ${appearance.pushVsOverlay === 'push' ? 'push-mode' : ''}`} data-launcher={appearance.launcherKind || 'classic'} data-route={route}>
      <ThemeBackground appearance={appearance} />
      <Sidebar activeRoute={route} onNavigate={go} onNewChat={newChat} />
      {mobileOpen ? <button className="scrim" aria-label="Close menu" onClick={() => setMobileOpen(false)} /> : null}

      <main className="main">
        <TopBar
          title={title}
          onToggleSidebar={toggleSidebar}
          model={model}
          onModelChange={setModel}
          showModel={route === 'chat' || route === 'home'}
          onNavigate={go}
          onNewChat={newChat}
          onToggleInspector={toggleInspector}
          inspectorOpen={inspectorOpen}
        />
        <ErrorBoundary>
          <Suspense fallback={<div className="content" style={{ display: 'grid', placeItems: 'center', minHeight: '40vh' }}>Loading…</div>}>
            {route === 'home' || route === 'chat' ? renderPage() : <div className="content">{renderPage()}</div>}
          </Suspense>
        </ErrorBoundary>
      </main>
      <ContextPanel open={inspectorOpen} onClose={toggleInspector} context={sessionContext} onAgentSelect={selectAgent} />
      <Notifications />
      <InstallApp />
    </div>
  );
}


export default function App() {
  return <AuthGate><AppContent /></AuthGate>;
}
