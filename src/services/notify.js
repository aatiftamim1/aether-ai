// Notifications (Project 2 §12). Simple in-app toast bus. No backend.
const SKEY = 'aether.settings';
let listeners = [];

function toastsEnabled() {
  try {
    const saved = JSON.parse(localStorage.getItem(SKEY) || '{}');
    return saved.notif !== false;
  } catch {
    return true;
  }
}

export function onNotify(fn) { listeners.push(fn); return () => { listeners = listeners.filter((l) => l !== fn); }; }
export function notify(message, type = 'info', ttl = 3200) {
  if (!toastsEnabled()) return null;
  const n = { id: Date.now() + Math.random(), message, type, ttl };
  listeners.forEach((l) => l(n));
  return n;
}
export const success = (m) => notify(m, 'success');
export const error = (m) => notify(m, 'error');
