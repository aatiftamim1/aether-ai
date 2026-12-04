// Cross-device appearance sync using public.user_settings.preferences.
// Local storage remains the source of truth for instant rendering; the account
// copy is merged, never replaced. No fake "synced" state is displayed.
import { loadPreferences, mergePreferences } from './userSettings.js';
import { THEMES, loadAppearance, persistAppearance } from './appearanceService.js';

export function shouldPullRemote(local, remote) {
  if (!remote || typeof remote !== 'object') return false;
  if (!THEMES.some((theme) => theme.id === remote.theme)) return false;
  const remoteTime = Number(remote.updatedAt);
  const localTime = Number(local && local.updatedAt);
  if (!Number.isFinite(remoteTime) || remoteTime <= 0) return false;
  return remoteTime > (Number.isFinite(localTime) ? localTime : 0);
}

export async function pullAccountAppearance() {
  const context = await loadPreferences();
  if (!context.userId) return { applied: false, reason: 'signed-out' };
  const remote = context.preferences?.appearance;
  const local = loadAppearance();
  if (!shouldPullRemote(local, remote)) return { applied: false, reason: 'local-current' };
  persistAppearance(remote);
  return { applied: true, reason: 'account-newer' };
}

let pushTimer = null;
let lastSaved = '';

export function queueAppearancePush(state, delay = 900) {
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(async () => {
    pushTimer = null;
    try {
      const snapshot = { ...(state || loadAppearance()) };
      const serialized = JSON.stringify(snapshot);
      if (serialized === lastSaved) return;
      await mergePreferences({ appearance: snapshot });
      lastSaved = serialized;
    } catch {
      // Local appearance is already applied. Cloud sync failed silently rather
      // than claiming a save that did not happen.
    }
  }, delay);
}
