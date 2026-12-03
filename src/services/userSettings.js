// Per-user settings stored in Supabase public.user_settings.
// RLS restricts every row to its owner (auth.uid() = user_id).
// This module merges preference keys instead of replacing the whole object, so
// independent features (appearance, business ledger, plugins) cannot erase each
// other's saved data.
import { supabase, supabaseConfigured } from './supabase.js';

async function readRow(userId) {
  const { data, error } = await supabase
    .from('user_settings')
    .select('preferences, memory_enabled')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw new Error('Could not load account settings: ' + error.message);
  return data || null;
}

export async function loadPreferences() {
  if (!supabaseConfigured() || !supabase) {
    return { userId: null, preferences: {}, memoryEnabled: null, source: 'unconfigured' };
  }
  const { data, error } = await supabase.auth.getUser();
  if (error) throw new Error('Could not verify your session: ' + error.message);
  const user = data?.user || null;
  if (!user) return { userId: null, preferences: {}, memoryEnabled: null, source: 'signed-out' };
  const row = await readRow(user.id);
  return {
    userId: user.id,
    preferences: (row && row.preferences) || {},
    memoryEnabled: typeof row?.memory_enabled === 'boolean' ? row.memory_enabled : null,
    source: 'cloud',
  };
}

let writeQueue = Promise.resolve();

async function doMerge(patch, options) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    throw new Error('Preferences patch must be an object.');
  }
  const providedUserId = typeof options.userId === 'string' && options.userId ? options.userId : null;
  let userId = providedUserId;
  let preferences = {};
  if (userId) {
    const row = await readRow(userId);
    preferences = (row && row.preferences) || {};
  } else {
    const context = await loadPreferences();
    userId = context.userId;
    preferences = context.preferences || {};
  }
  if (!userId) throw new Error('Sign in to save account data.');
  const next = { ...preferences, ...patch };
  const row = { user_id: userId, preferences: next };
  if (typeof options.memoryEnabled === 'boolean') row.memory_enabled = options.memoryEnabled;
  const { error } = await supabase.from('user_settings').upsert(row, { onConflict: 'user_id' });
  if (error) throw new Error('Could not save account data: ' + error.message);
  return next;
}

// Serialized read-merge-write. Prevents two features in the same tab from
// clobbering each other when they save at nearly the same time.
export function mergePreferences(patch, options = {}) {
  const task = writeQueue.then(() => doMerge(patch, options));
  writeQueue = task.catch(() => {});
  return task;
}
