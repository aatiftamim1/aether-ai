successfully downloaded text file (SHA: fc8f0b66dc479b6ebd8feaba6ed75117953ed988)
import React from 'react';
import { createRoot } from 'react-dom/client';

import './styles/tokens.css';
import './styles/themes.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/components.css';

import './styles/animations.css';
import './styles/aether-unique.css'; // unique 'Aether Crystal' style layer
import './styles/theme-worlds.css'; // fixed Aether atmosphere and responsive guardrails
import './styles/mystic-gold.css'; // Aether Mystic signature: rune gold + obsidian glass
import './styles/luxury-system.css'; // exact fantasy tokens, typography, orb and loading craft
import './styles/appearance.css'; // 20 real themes + live customizer
import './styles/realms.css'; // realms + luxury/colour presentation
import './styles/launchers.css'; // 20 real workspace layouts
import './styles/responsive-layout.css'; // responsive alignment hardening
import './styles/theme-background.css';
import './styles/dashboard.css';
import './styles/backend-builder.css';
import './styles/mobile-preview.css'; // ChatGPT-style mobile preview; preserves AETHER tokens


// highlight.js theme for syntax-highlighted code blocks
import 'highlight.js/styles/github-dark-dimmed.css';

// Register PWA service worker (safe; no sensitive cache).
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => {});
  });
}

import App from './App.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';

import { loadAppearance, applyAppearance } from './services/appearanceService.js';
applyAppearance(loadAppearance());

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
