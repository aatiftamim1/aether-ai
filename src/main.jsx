import React from 'react';
import { createRoot } from 'react-dom/client';

import './styles/tokens.css';
import './styles/themes.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/components.css';

import './styles/animations.css';
import './styles/aether-unique.css'; // unique 'Aether Crystal' style layer
import './styles/theme-atmospheres.css'; // theme-specific fantasy scenes + luxury surface polish (last)

// highlight.js theme for syntax-highlighted code blocks
import 'highlight.js/styles/github-dark-dimmed.css';

import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
