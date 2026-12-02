let deferredPrompt = null;
const listeners = new Set();

function emit() { for (const fn of listeners) fn(getPWAInstallState()); }

export function getPWAInstallState() {
  const standalone = typeof window !== 'undefined' && (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
  return { canInstall: !!deferredPrompt && !standalone, installed: standalone };
}

export function subscribePWAInstall(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export async function promptPWAInstall() {
  if (!deferredPrompt) return { outcome: 'unavailable' };
  const prompt = deferredPrompt;
  deferredPrompt = null;
  emit();
  try {
    await prompt.prompt();
    const choice = await prompt.userChoice;
    return { outcome: choice?.outcome || 'dismissed' };
  } catch {
    return { outcome: 'error' };
  } finally {
    emit();
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    emit();
  });
  window.matchMedia?.('(display-mode: standalone)').addEventListener?.('change', emit);
}
