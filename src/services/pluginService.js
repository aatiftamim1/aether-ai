// Plugin / integration registry.
// Installed plugins and non-secret configuration are stored per user in
// public.user_settings.preferences (owner-only RLS). Provider secrets are never
// accepted or stored by the browser; they belong in Supabase Edge Function
// secrets, which this client cannot read or write.
import { loadPreferences, mergePreferences } from './userSettings.js';
import { streamChat } from './llm.js';
import { supabaseConfigured } from './supabase.js';

export const PLUGIN_CATALOG = [
  {
    id: 'aether-ai',
    name: 'AETHER AI Core',
    category: 'AI',
    description: 'Authenticated chat and streaming through the Supabase chat Edge Function. Live connection can be verified from this page.',
    requiresSecret: false,
    builtin: true,
    configFields: [],
  },
  {
    id: 'supabase',
    name: 'Supabase',
    category: 'Data',
    description: 'Account data, private storage and per-user settings. Availability is detected from the build environment.',
    requiresSecret: false,
    builtin: true,
    configFields: [],
  },
  {
    id: 'github',
    name: 'GitHub',
    category: 'Developer',
    description: 'Repository context and developer workflows. A server-side token is required before any authenticated GitHub call can run.',
    requiresSecret: true,
    builtin: false,
    configFields: [
      { key: 'owner', label: 'Repository owner', placeholder: 'your-username' },
      { key: 'repo', label: 'Repository name', placeholder: 'your-repository' },
    ],
  },
  {
    id: 'cloudflare',
    name: 'Cloudflare',
    category: 'Developer',
    description: 'Pages and Workers status for your own account. Requires an account ID plus a server-side API token.',
    requiresSecret: true,
    builtin: false,
    configFields: [
      { key: 'accountId', label: 'Account ID', placeholder: '32-character account id' },
    ],
  },
  {
    id: 'openai-compatible',
    name: 'OpenAI-compatible provider',
    category: 'AI',
    description: 'Point AETHER at another OpenAI-compatible gateway. Endpoint and model are saved here; the API key must be a server-side secret.',
    requiresSecret: true,
    builtin: false,
    configFields: [
      { key: 'baseUrl', label: 'Base URL', placeholder: 'https://api.example.com/v1' },
      { key: 'model', label: 'Model', placeholder: 'model-name' },
    ],
  },
];

const SECRET_KEY = /secret|token|password|api[_-]?key|bearer|credential/i;
const MAX_VALUE = 300;

export function findPlugin(id) {
  return PLUGIN_CATALOG.find((plugin) => plugin.id === id) || null;
}

function sanitizeConfig(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  for (const [key, value] of Object.entries(raw)) {
    if (SECRET_KEY.test(key)) continue;
    if (typeof value !== 'string') continue;
    const text = value.trim().slice(0, MAX_VALUE);
    if (text) out[key] = text;
  }
  return out;
}

export function normalizePluginState(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const rows = Array.isArray(source.installed) ? source.installed : [];
  const seen = new Set();
  const installed = [];
  for (const row of rows) {
    if (!row || typeof row.id !== 'string' || seen.has(row.id)) continue;
    const plugin = findPlugin(row.id);
    if (!plugin) continue;
    seen.add(row.id);
    installed.push({
      id: row.id,
      enabled: row.enabled !== false,
      installedAt: typeof row.installedAt === 'string' ? row.installedAt : '',
      config: sanitizeConfig(row.config),
    });
  }
  return { version: 1, installed };
}

function clone(state) {
  return { version: 1, installed: state.installed.map((item) => ({ ...item, config: { ...item.config } })) };
}

export function isInstalled(state, id) {
  return normalizePluginState(state).installed.some((item) => item.id === id);
}

export function installPlugin(state, id) {
  const plugin = findPlugin(id);
  if (!plugin) throw new Error('Unknown plugin: ' + id);
  const base = normalizePluginState(state);
  if (base.installed.some((item) => item.id === id)) return base;
  return {
    version: 1,
    installed: [...base.installed, { id, enabled: true, installedAt: new Date().toISOString(), config: {} }],
  };
}

export function uninstallPlugin(state, id) {
  const base = normalizePluginState(state);
  return { version: 1, installed: base.installed.filter((item) => item.id !== id) };
}

export function setPluginEnabled(state, id, enabled) {
  const base = normalizePluginState(state);
  if (!base.installed.some((item) => item.id === id)) throw new Error('Install this plugin first.');
  return {
    version: 1,
    installed: base.installed.map((item) => (item.id === id ? { ...item, enabled: enabled !== false } : item)),
  };
}

export function updatePluginConfig(state, id, patch) {
  const plugin = findPlugin(id);
  if (!plugin) throw new Error('Unknown plugin: ' + id);
  const base = normalizePluginState(state);
  const current = base.installed.find((item) => item.id === id);
  if (!current) throw new Error('Install this plugin before configuring it.');
  const config = { ...current.config };
  for (const [key, value] of Object.entries(patch || {})) {
    if (SECRET_KEY.test(key)) {
      throw new Error('Secrets are never stored in the browser. Configure them as server-side Edge Function secrets.');
    }
    if (!plugin.configFields.some((field) => field.key === key)) continue;
    const text = String(value === null || value === undefined ? '' : value).trim().slice(0, MAX_VALUE);
    if (text) config[key] = text;
    else delete config[key];
  }
  return {
    version: 1,
    installed: base.installed.map((item) => (item.id === id ? { ...item, config } : item)),
  };
}

export function requiredConfigMissing(plugin, config) {
  if (!plugin || !Array.isArray(plugin.configFields)) return [];
  return plugin.configFields
    .filter((field) => field.required !== false)
    .filter((field) => !String((config && config[field.key]) || '').trim())
    .map((field) => field.label);
}

export function pluginStatus(plugin, context = {}) {
  const signedIn = context.signedIn === true;
  const supabaseReady = context.supabaseReady === true;
  const installed = context.installed === true;
  if (!plugin) return { state: 'unknown', label: 'Unknown' };
  if (plugin.id === 'aether-ai') {
    if (!supabaseReady) return { state: 'unconfigured', label: 'Backend unavailable' };
    return signedIn ? { state: 'connected', label: 'Connected' } : { state: 'needs-signin', label: 'Sign in required' };
  }
  if (plugin.id === 'supabase') {
    return supabaseReady ? { state: 'connected', label: 'Configured' } : { state: 'unconfigured', label: 'Not configured' };
  }
  if (installed) {
    const missing = requiredConfigMissing(plugin, context.config || {});
    if (missing.length) return { state: 'needs-config', label: 'Configuration needed' };
    return plugin.requiresSecret
      ? { state: 'needs-credential', label: 'Server credential needed' }
      : { state: 'installed', label: 'Installed' };
  }
  return { state: 'available', label: 'Available' };
}

export async function loadPluginState() {
  const context = await loadPreferences();
  return {
    signedIn: Boolean(context.userId),
    state: normalizePluginState(context.preferences?.plugins),
  };
}

export async function savePluginState(state) {
  const next = await mergePreferences({ plugins: normalizePluginState(state) });
  return normalizePluginState(next.plugins);
}

// Real request through the authenticated edge function. Used only after the
// user presses "Verify connection"; errors are surfaced verbatim.
export async function verifyAetherAi(model) {
  if (!supabaseConfigured()) throw new Error('Supabase is not configured, so the secure AI edge is unavailable.');
  const reply = await streamChat({
    messages: [{ role: 'user', content: 'Reply with the single word: OK' }],
    model,
    webSearch: false,
  });
  return String(reply || '').trim();
}
