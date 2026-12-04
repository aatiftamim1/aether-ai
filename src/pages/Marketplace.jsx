import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import { listAgents } from '../services/agentService.js';
import { supabaseConfigured } from '../services/supabase.js';
import { notify } from '../services/notify.js';
import {
  PLUGIN_CATALOG, installPlugin, uninstallPlugin, setPluginEnabled,
  updatePluginConfig, normalizePluginState, loadPluginState, savePluginState,
  pluginStatus, requiredConfigMissing, verifyAetherAi,
} from '../services/pluginService.js';

const STATUS_STYLE = {
  connected: 'var(--accent)',
  installed: 'var(--accent)',
  available: 'var(--muted)',
  'needs-config': 'var(--warning, #facc15)',
  'needs-credential': 'var(--warning, #facc15)',
  'needs-signin': 'var(--warning, #facc15)',
  'unconfigured': 'var(--danger)',
};

export default function Marketplace() {
  const [agents, setAgents] = useState([]);
  const [agentsError, setAgentsError] = useState('');
  const [state, setState] = useState('loading');
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [pluginState, setPluginState] = useState(() => normalizePluginState(null));
  const [signedIn, setSignedIn] = useState(false);
  const [busy, setBusy] = useState('');
  const [drafts, setDrafts] = useState({});
  const [verify, setVerify] = useState({ status: 'idle', text: '' });

  useEffect(() => {
    let active = true;
    (async () => {
      const [contextResult, agentsResult] = await Promise.allSettled([loadPluginState(), listAgents()]);
      if (!active) return;
      if (agentsResult.status === 'fulfilled') setAgents(agentsResult.value || []);
      else setAgentsError(agentsResult.reason?.message || 'Agent catalog unavailable.');
      if (contextResult.status === 'fulfilled') {
        setSignedIn(contextResult.value.signedIn);
        setPluginState(contextResult.value.state);
        setState(contextResult.value.signedIn ? 'ready' : 'signed-out');
      } else {
        setError(contextResult.reason?.message || 'Unable to load the plugin registry.');
        setState('error');
      }
    })();
    return () => { active = false; };
  }, []);

  async function persist(next, message) {
    setBusy('save');
    setActionError('');
    try {
      const saved = await savePluginState(next);
      setPluginState(saved);
      notify(message, 'success');
    } catch (saveError) {
      setActionError(saveError?.message || 'Could not save plugin settings.');
    } finally {
      setBusy('');
    }
  }

  function installedEntry(id) { return pluginState.installed.find((item) => item.id === id) || null; }

  function configFor(id) {
    if (drafts[id]) return drafts[id];
    const entry = installedEntry(id);
    return entry ? entry.config : {};
  }

  function onConfig(id, key, value) {
    setDrafts((current) => ({ ...current, [id]: { ...configFor(id), [key]: value } }));
  }

  async function onInstall(id) {
    try { await persist(installPlugin(pluginState, id), 'Plugin added to your account'); }
    catch (installError) { setActionError(installError?.message || 'Could not install plugin.'); }
  }

  async function onUninstall(id) {
    if (!window.confirm('Remove this plugin and its saved configuration from your account?')) return;
    await persist(uninstallPlugin(pluginState, id), 'Plugin removed');
  }

  async function onToggle(id, enabled) {
    try { await persist(setPluginEnabled(pluginState, id, enabled), enabled ? 'Plugin enabled' : 'Plugin disabled'); }
    catch (toggleError) { setActionError(toggleError?.message || 'Could not update plugin.'); }
  }

  async function onSaveConfig(id) {
    let next;
    try { next = updatePluginConfig(pluginState, id, configFor(id)); }
    catch (configError) { setActionError(configError.message); return; }
    await persist(next, 'Plugin configuration saved');
  }

  async function onVerify() {
    setVerify({ status: 'running', text: 'Sending a real request through the secure edge…' });
    try {
      const reply = await verifyAetherAi();
      setVerify({ status: 'ok', text: 'Connected. The model replied: ' + (reply || '(empty response)').slice(0, 160) });
    } catch (verifyError) {
      setVerify({ status: 'error', text: verifyError?.message || 'Connection failed.' });
    }
  }

  return (
    <div className="page page-transition">
      <PageHeader icon="store" title="Marketplace & Plugins" subtitle="Install integrations and manage your agent catalog."
        note="Plugin state is saved per account · provider secrets stay in server-side Edge Function secrets"
        action={<a className="btn btn-outline btn-sm" href="#/agents"><Icon name="bot" size={14} /> Agent Studio</a>} />

      {error ? <GlassCard><p role="alert" style={{ color: 'var(--danger)' }}>{error}</p></GlassCard> : null}

      <GlassCard style={{ marginBottom: 18 }}>
        <div className="dashboard-section-head">
          <div><h3>Connection status</h3><p className="muted">Detected from the real build environment and your session.</p></div>
          <span className="badge" style={{ color: supabaseConfigured() ? 'var(--accent)' : 'var(--danger)' }}>
            {supabaseConfigured() ? 'Supabase configured' : 'Supabase not configured'}
          </span>
        </div>
        <p className="muted" style={{ fontSize: '.82rem', marginTop: 6 }}>
          {state === 'signed-out' ? 'Sign in to install plugins and save configuration.' : null}
          {state === 'ready' ? 'Signed in. Plugin installs and non-secret configuration save to your account.' : null}
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={onVerify} disabled={verify.status === 'running' || !signedIn}>
            <Icon name="zap" size={14} /> {verify.status === 'running' ? 'Verifying…' : 'Verify AETHER AI connection'}
          </button>
          <a className="btn btn-outline btn-sm" href="#/settings"><Icon name="user" size={14} /> Account settings</a>
        </div>
        {verify.text ? (
          <p role="status" className="muted" style={{ marginTop: 8, fontSize: '.8rem', color: verify.status === 'error' ? 'var(--danger)' : verify.status === 'ok' ? 'var(--accent)' : undefined }}>
            {verify.text}
          </p>
        ) : null}
        {!signedIn ? <p className="muted" style={{ fontSize: '.75rem', marginTop: 6 }}>The connection test requires a signed-in session because it uses your authenticated quota.</p> : null}
      </GlassCard>

      {actionError ? <GlassCard style={{ marginBottom: 14 }}><p role="alert" style={{ color: 'var(--danger)' }}>{actionError}</p></GlassCard> : null}

      <h3 style={{ margin: '4px 0 12px' }}>Integrations</h3>
      <div className="grid">
        {PLUGIN_CATALOG.map((plugin) => {
          const entry = installedEntry(plugin.id);
          const status = pluginStatus(plugin, {
            signedIn,
            supabaseReady: supabaseConfigured(),
            installed: Boolean(entry),
            config: entry ? entry.config : {},
          });
          const missing = entry ? requiredConfigMissing(plugin, configFor(plugin.id)) : [];
          return (
            <GlassCard key={plugin.id}>
              <div className="dashboard-section-head">
                <div><h3>{plugin.name}</h3><p className="muted">{plugin.category}</p></div>
                <span className="badge" style={{ color: STATUS_STYLE[status.state] || 'var(--muted)' }}>{status.label}</span>
              </div>
              <p className="card-desc">{plugin.description}</p>

              {plugin.requiresSecret ? (
                <p className="muted" style={{ fontSize: '.74rem', marginTop: 6 }}>
                  <Icon name="lock" size={12} /> API keys are never entered or stored here. Add them as Supabase Edge Function secrets before enabling server calls.
                </p>
              ) : null}

              {entry ? (
                <div style={{ marginTop: 10 }}>
                  {plugin.configFields.length ? (
                    <div className="form-grid-2">
                      {plugin.configFields.map((field) => (
                        <label className="field" key={field.key}>{field.label}
                          <input className="input" value={configFor(plugin.id)[field.key] || ''} placeholder={field.placeholder || ''}
                            onChange={(event) => onConfig(plugin.id, field.key, event.target.value)} />
                        </label>
                      ))}
                    </div>
                  ) : null}

                  {missing.length ? <p className="muted" style={{ fontSize: '.76rem', marginTop: 6 }}>Still needed: {missing.join(', ')}</p> : null}

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                    {plugin.configFields.length ? (
                      <button type="button" className="btn btn-primary btn-sm" disabled={busy === 'save'} onClick={() => onSaveConfig(plugin.id)}>Save configuration</button>
                    ) : null}
                    <button type="button" className="btn btn-outline btn-sm" disabled={busy === 'save'} onClick={() => onToggle(plugin.id, !entry.enabled)}>
                      {entry.enabled ? 'Disable' : 'Enable'}
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" disabled={busy === 'save'} onClick={() => onUninstall(plugin.id)}>
                      <Icon name="trash" size={14} /> Remove
                    </button>
                  </div>
                  <p className="muted" style={{ fontSize: '.72rem', marginTop: 6 }}>
                    {entry.enabled ? 'Enabled in your account.' : 'Installed but disabled.'}
                    {plugin.requiresSecret ? ' Server calls remain inactive until the matching Edge Function secret exists.' : ''}
                  </p>
                </div>
              ) : (
                <button type="button" className="btn btn-outline btn-sm" style={{ marginTop: 10 }} disabled={!signedIn || busy === 'save'} onClick={() => onInstall(plugin.id)}>
                  <Icon name="plus" size={14} /> Install
                </button>
              )}
            </GlassCard>
          );
        })}
      </div>

      <h3 style={{ margin: '22px 0 12px' }}>Your saved agents</h3>
      {agentsError ? <GlassCard><p role="alert" className="muted" style={{ color: 'var(--danger)' }}>{agentsError}</p></GlassCard> : null}
      {state === 'loading' ? <GlassCard><p className="muted">Loading your agent catalog…</p></GlassCard> : agents.length ? (
        <div className="grid">
          {agents.map((agent) => (
            <GlassCard key={agent.id}>
              <div className="dashboard-section-head"><h3>{agent.name}</h3><span className="badge">Saved agent</span></div>
              <p className="card-desc">{agent.description || agent.instructions || 'No description provided.'}</p>
              <a className="btn btn-outline btn-sm" href="#/agents">Open Agents</a>
            </GlassCard>
          ))}
        </div>
      ) : (
        <GlassCard>
          <div className="dashboard-empty">
            <Icon name="store" size={22} />
            <h3>No saved agents yet</h3>
            <p>Create an agent in Agent Studio; it appears here immediately. There is no public marketplace feed connected.</p>
            <a className="btn btn-primary btn-sm" href="#/agents">Open Agent Studio</a>
          </div>
        </GlassCard>
      )}
    </div>
  );
}
