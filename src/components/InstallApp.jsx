import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';

// Safe PWA install UX. No fake prompt; shows only when browser supports it.
// iOS: no beforeinstallprompt -> show manual instruction.
export default function InstallApp() {
  const [deferred, setDeferred] = useState(null);
  const [showIos, setShowIos] = useState(false);

  useEffect(() => {
    function onBeforeInstall(e) { e.preventDefault(); setDeferred(e); }
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (isIos && !standalone) setShowIos(true);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  if (!deferred && !showIos) return null;

  return (
    <div style={{ position: 'fixed', bottom: 14, left: 14, zIndex: 90, display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 'min(320px, 86vw)' }}>
      {deferred ? (
        <button className="btn btn-primary btn-sm" onClick={() => { deferred.prompt(); setDeferred(null); }}>
          <Icon name="download" size={14} /> Install AETHER AI
        </button>
      ) : null}
      {showIos ? (
        <div className="card glass" style={{ padding: 10, fontSize: '.78rem' }}>
          iOS: tap Share → “Add to Home Screen”.
        </div>
      ) : null}
    </div>
  );
}
