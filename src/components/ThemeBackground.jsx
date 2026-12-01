
import { useState } from 'react';
import { THEMES } from '../services/appearanceService.js';
import { THEME_ARTWORK } from '../data/themeArtwork.js';

export default function ThemeBackground({ appearance }) {
  const theme = THEMES.find((item) => item.id === appearance?.theme) || THEMES[1] || THEMES[0];
  const [failedSource, setFailedSource] = useState('');
  const source = appearance?.customBackground || THEME_ARTWORK[theme.id] || '';
  const fallback = source && source !== failedSource ? source : '';
  const disabled = appearance?.background === 'none';
  return <div className={`theme-background theme-${theme.id} ${appearance?.customBackground ? 'has-custom-art' : ''} ${disabled ? 'is-disabled' : ''} ${theme.mode === 'light' ? 'is-light' : ''} ${appearance?.background === 'aurora' ? 'has-aurora' : ''} ${appearance?.background === 'starlight' ? 'has-starlight' : ''}`} style={{ '--art-bg': theme.bg, '--art-a': theme.accent, '--art-b': theme.secondary }} aria-hidden="true">
    {fallback ? <img key={fallback} src={fallback} alt="" loading="eager" fetchPriority="high" decoding="async" onError={() => setFailedSource(fallback)} /> : null}
  </div>;
}
