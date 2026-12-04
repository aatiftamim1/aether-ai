import React, { useState } from 'react';
import NavigationGestures from '../components/NavigationGestures.jsx';
import SupabaseStatus from '../components/SupabaseStatus.jsx';
import OwnerBadge from '../components/OwnerBadge.jsx';
import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import { MODELS } from '../data/navigation.js';
import { supabase, supabaseConfigured } from '../services/supabase.js';
import { mergePreferences } from '../services/userSettings.js';
import { listMemories, createMemory, updateMemory, deleteMemory } from '../services/memoryService.js';
import { notify } from '../services/notify.js';
import { getPWAInstallState, promptPWAInstall, subscribePWAInstall } from '../services/pwaInstall.js';

function Row({ label, desc, children }) {
  return (
    <div className="pref-row">
      <div className="pref-copy"><div style={{ fontWeight: 500, fontSize: '.9rem' }}>{label}</div>{desc ? <div className="muted" style={{ fontSize: '.78rem' }} aria-live="polite">{desc}</div> : null}</div>
      {children}
    </div>
  );
}

function Switch({ on, onClick, label = 'Setting' }) { return <button type="button" className={`switch ${on ? 'on' : ''}`} onClick={onClick} aria-pressed={on} aria-label={label} />; }

const SKEY = 'aether.settings';
function clearLocalAetherData() {
  if (!window.confirm('Clear AETHER local settings and cached UI data? Cloud conversations are not deleted.')) return;
  for (let i = localStorage.length - 1; i >= 0; i -= 1) {
    const key = localStorage.key(i);
    if (key && key.startsWith('aether.')) localStorage.removeItem(key);
  }
  window.location.reload();
}
function loadS() { try { return JSON.parse(localStorage.getItem(SKEY) || '{}'); } catch { return {}; } }

export default function Settings({ model, onModelChange, provider = 'opencode', onProviderChange }) {
  const [saved] = useState(loadS);
  const [memory, setMemory] = useState(saved.memory ?? true);
  const [notif, setNotif] = useState(saved.notif ?? true);
  const [enterToSend, setEnterToSend] = useState(saved.enterToSend ?? true);
  const [temperature, setTemperature] = useState(saved.temperature ?? 0.7);
  const [motion, setMotion] = useState(saved.motion ?? true);
  const [glow, setGlow] = useState(saved.glow ?? true);
  const [accountEmail, setAccountEmail] = useState('');
  const [profileName, setProfileName] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');
  const [saveState, setSaveState] = useState('idle');
  const [notifyPermission, setNotifyPermission] = useState(() => (typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'));
  const [pwaInstall, setPwaInstall] = useState(() => getPWAInstallState());
  const [installingPWA, setInstallingPWA] = useState(false);
  const [userId, setUserId] = useState(null);
  const [remoteReady, setRemoteReady] = useState(false);
  const [memoryItems, setMemoryItems] = useState([]);
  const [memoryDraft, setMemoryDraft] = useState('');
  const [memoryCategory, setMemoryCategory] = useState('preference');
  const [editingMemoryId, setEditingMemoryId] = useState(null);
  const [editingMemoryDraft, setEditingMemoryDraft] = useState('');
  const [editingMemoryCategory, setEditingMemoryCategory] = useState('preference');
  const [memoryLoading, setMemoryLoading] = useState(true);
  const [memorySaving, setMemorySaving] = useState(false);
  const [memoryError, setMemoryError] = useState('');

  React.useEffect(() => {
    let active = true;
    async function loadAccountSettings() {
      if (!supabaseConfigured() || !supabase) {
        try { const items = await listMemories(); if (active) setMemoryItems(items); }
        catch (error) { if (active) setMemoryError(error?.message || 'Unable to load Memory.'); }
        finally { if (active) { setMemoryLoading(false); setRemoteReady(true); } }
        return;
      }
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) {
        if (active) { setRemoteReady(true); setMemoryLoading(false); }
        return;
      }
      if (active) {
        setUserId(authData.user.id);
        setAccountEmail(authData.user.email || '');
        setProfileName(authData.user.user_metadata?.full_name || (authData.user.email || '').split('@')[0] || '');
      }
      const { data: row, error } = await supabase.from('user_settings').select('preferences,memory_enabled').eq('user_id', authData.user.id).maybeSingle();
      if (error) console.error('Unable to load account settings:', error.message);
      if (active && row) {
        const preferences = row.preferences || {};
        if (typeof row.memory_enabled === 'boolean') setMemory(row.memory_enabled);
        if (typeof preferences.notif === 'boolean') setNotif(preferences.notif);
        if (typeof preferences.motion === 'boolean') setMotion(preferences.motion);
        if (typeof preferences.glow === 'boolean') setGlow(preferences.glow);
        if (typeof preferences.enterToSend === 'boolean') setEnterToSend(preferences.enterToSend);
        if (typeof preferences.temperature === 'number') setTemperature(Math.min(2, Math.max(0, preferences.temperature)));
        if (typeof preferences.model === 'string' && MODELS.includes(preferences.model)) onModelChange?.(preferences.model);
        if (['opencode', 'nara-router', 'cloudflare-workers-ai'].includes(preferences.provider)) onProviderChange?.(preferences.provider);
      }
      try {
        const items = await listMemories();
        if (active) { setMemoryItems(items); setMemoryError(''); }
      } catch (memoryLoadError) {
        if (active) setMemoryError(memoryLoadError?.message || 'Memory storage is not ready.');
      } finally {
        if (active) { setMemoryLoading(false); setRemoteReady(true); }
      }
    }
    loadAccountSettings().catch((error) => { console.error('Settings sync failed:', error); if (active) { setRemoteReady(true); setMemoryLoading(false); } });
    return () => { active = false; };
  }, []);

  React.useEffect(() => {
    try { localStorage.setItem(SKEY, JSON.stringify({ memory, notif, motion, glow, enterToSend, temperature })); } catch {}
    document.documentElement.style.setProperty('--glow-strength', glow ? '1' : '0');
    document.documentElement.classList.toggle('reduce-motion', !motion);
  }, [memory, notif, motion, glow, enterToSend, temperature]);

  React.useEffect(() => {
    if (!remoteReady || !userId || !supabase) return undefined;
    setSaveState('saving');
    const timer = setTimeout(async () => {
      try {
        // Merge only these keys so other modules (business ledger, plugins,
        // appearance) keep their saved preferences.
        await mergePreferences(
          { notif, motion, glow, model, provider, enterToSend, temperature },
          { memoryEnabled: memory, userId }
        );
        setSaveState('saved');
      } catch (error) {
        console.error('Unable to save account settings:', error?.message || error);
        setSaveState('error');
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [remoteReady, userId, memory, notif, motion, glow, model, provider, enterToSend, temperature]);

  React.useEffect(() => subscribePWAInstall(setPwaInstall), []);

  async function installPWA() {
    if (installingPWA) return;
    setInstallingPWA(true);
    try {
      const result = await promptPWAInstall();
      if (result.outcome === 'accepted') notify('AETHER AI installed', 'success');
      if (result.outcome === 'dismissed') notify('Install dismissed', 'info');
      if (result.outcome === 'unavailable') notify('Install prompt unavailable. Use your browser menu to install this app.', 'info');
    } finally {
      setInstallingPWA(false);
      setPwaInstall(getPWAInstallState());
    }
  }

  async function addMemoryItem() {
    if (!memoryDraft.trim() || memorySaving) return;
    setMemorySaving(true);
    setMemoryError('');
    try {
      const item = await createMemory({ content: memoryDraft, category: memoryCategory });
      setMemoryItems((current) => [item, ...current]);
      setMemoryDraft('');
      notify('Memory saved', 'success');
    } catch (error) {
      setMemoryError(error?.message || 'Memory could not be saved.');
      notify(error?.message || 'Memory could not be saved', 'error');
    } finally { setMemorySaving(false); }
  }

  async function removeMemoryItem(id) {
    if (!window.confirm('Delete this saved memory?')) return;
    try {
      await deleteMemory(id);
      setMemoryItems((current) => current.filter((item) => item.id !== id));
      notify('Memory deleted', 'success');
    } catch (error) {
      setMemoryError(error?.message || 'Memory could not be deleted.');
      notify(error?.message || 'Memory could not be deleted', 'error');
    }
  }

  function beginMemoryEdit(item) {
    setEditingMemoryId(item.id);
    setEditingMemoryDraft(item.content || '');
    setEditingMemoryCategory(item.category || 'preference');
  }

  async function saveMemoryEdit(id) {
    try {
      const updated = await updateMemory(id, { content: editingMemoryDraft, category: editingMemoryCategory });
      setMemoryItems((current) => current.map((item) => item.id === id ? updated : item));
      setEditingMemoryId(null);
      notify('Memory updated', 'success');
    } catch (error) {
      setMemoryError(error?.message || 'Memory could not be updated.');
      notify(error?.message || 'Memory could not be updated', 'error');
    }
  }

  async function saveProfile() {
    if (!supabase) return;
    setProfileSaving(true);
    setProfileMessage('');
    try {
      const { error } = await supabase.auth.updateUser({ data: { full_name: profileName.trim() } });
      if (error) throw error;
      setProfileMessage('Profile saved.');
      window.dispatchEvent(new Event('aether:profile-changed'));
    } catch (error) {
      setProfileMessage(error?.message || 'Could not save profile.');
    } finally {
      setProfileSaving(false);
    }
  }

  function toggleNotifications() {
    const next = !notif;
    setNotif(next);
    try {
      const saved = JSON.parse(localStorage.getItem(SKEY) || '{}');
      localStorage.setItem(SKEY, JSON.stringify({ ...saved, notif: next }));
    } catch {}
    // Browser push delivery is not wired; this toggle controls in-app toasts only.
    if (typeof Notification !== 'undefined') setNotifyPermission(Notification.permission);
  }

  return (
    <div className="page page-transition">
      <PageHeader icon="settings" title="Settings" subtitle="Account, AI, motion and privacy." />

      <GlassCard style={{ marginBottom: 14 }}>
        <h3 style={{ marginBottom: 4 }}>Account</h3>
        <Row label={accountEmail || 'Signed-in account'} desc="Supabase Auth session">
          {supabaseConfigured() ? <button type="button" className="btn btn-outline btn-sm" onClick={() => supabase?.auth.signOut()}>Sign out</button> : <span className="badge">Local demo</span>}
        </Row>
        {supabaseConfigured() ? (
          <div className="field" style={{ marginTop: 10 }}>
            <label>Display name</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input className="input" style={{ maxWidth: 280 }} value={profileName} onChange={(e) => setProfileName(e.target.value)} maxLength={80} placeholder="Your name" />
              <button type="button" className="btn btn-primary btn-sm" onClick={saveProfile} disabled={profileSaving || !profileName.trim()}>
                {profileSaving ? 'Saving…' : 'Save profile'}
              </button>
            </div>
            {profileMessage ? <p className="muted" style={{ fontSize: '.76rem', marginTop: 6 }}>{profileMessage}</p> : null}
            <p className="muted" style={{ fontSize: '.76rem', marginTop: 6 }}>Stored in your Supabase account and shown in the sidebar.</p>
          </div>
        ) : null}
      </GlassCard>

      <GlassCard style={{ marginBottom: 14 }}>
        <h3 style={{ marginBottom: 4 }}>AI</h3>
        <Row label="AI provider" desc="OpenCode and NaraRouter use your existing secure Supabase secrets. Cloudflare Workers AI provides a 10,000-neuron daily free allocation on Workers Free; usage beyond that is billable on Workers Paid.">
          <select className="input" style={{ width: 'auto', maxWidth: 220 }} value={provider} onChange={(e) => onProviderChange?.(e.target.value)}>
            <option value="opencode">OpenCode (default)</option>
            <option value="nara-router">NaraRouter</option>
            <option value="cloudflare-workers-ai">Cloudflare Workers AI (free allocation)</option>
          </select>
        </Row>
        <Row label="Default model" desc="Used for new conversations. Cloudflare free mode uses its configured model.">
          <select className="input" style={{ width: 'auto' }} value={model} onChange={(e) => onModelChange(e.target.value)}>
            {MODELS.map((m) => <option key={m}>{m}</option>)}
          </select>
        </Row>
        <Row label="Memory" desc="Use saved memories as context in chats."><Switch on={memory} onClick={() => setMemory((v) => !v)} label="Use saved memories" /></Row>
        <Row label="Notifications" desc={`In-app toasts ${notif ? 'enabled' : 'disabled'}. Browser push delivery is not wired; browser permission is separate and not required for in-app toasts.${notifyPermission === 'granted' ? ' Browser permission: granted.' : notifyPermission === 'denied' ? ' Browser permission: blocked.' : notifyPermission === 'unsupported' ? ' Browser notifications unsupported.' : notifyPermission === 'default' ? ' Browser permission: not requested.' : ''}`}>
          <Switch on={notif} onClick={toggleNotifications} label="In-app toast notifications" />
        </Row>
        <Row label="Enter to send" desc="Press Enter to send, Shift+Enter for a new line."><Switch on={enterToSend} onClick={() => setEnterToSend((v) => !v)} label="Enter to send" /></Row>
        <Row label="Temperature" desc={`Creativity: ${temperature.toFixed(1)} (0 = focused, 2 = creative)`}>
          <input type="range" min="0" max="2" step="0.1" value={temperature} onChange={(e) => setTemperature(Number(e.target.value))} style={{ width: 160 }} />
        </Row>
        <p className="muted" style={{ fontSize: '.72rem', marginTop: 6 }} aria-live="polite">
          {saveState === 'saving' ? 'Saving account settings…' : saveState === 'saved' ? 'Account settings saved.' : saveState === 'error' ? 'Could not save account settings.' : ''}
        </p>
      </GlassCard>

      <GlassCard style={{ marginBottom: 14 }}>
        <h3 style={{ marginBottom: 4 }}>Saved Memory</h3>
        <p className="muted" style={{ fontSize: '.8rem', margin: '4px 0 12px' }}>Add facts or preferences you want AETHER to use when relevant. These are user-managed; nothing is automatically extracted.</p>
        <textarea className="textarea" rows={3} maxLength={1000} value={memoryDraft} onChange={(e) => setMemoryDraft(e.target.value)} placeholder="Example: I prefer concise explanations with practical steps." />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
          <select className="input" style={{ width: 'auto' }} value={memoryCategory} onChange={(e) => setMemoryCategory(e.target.value)}>
            <option value="preference">Preference</option>
            <option value="project">Project</option>
            <option value="workflow">Workflow</option>
            <option value="other">Other</option>
          </select>
          <button type="button" className="btn btn-primary btn-sm" disabled={!memoryDraft.trim() || memorySaving} onClick={addMemoryItem}>
            <Icon name="plus" size={13} /> {memorySaving ? 'Saving…' : 'Save memory'}
          </button>
        </div>
        {memoryError ? <p className="muted" style={{ color: 'var(--danger)', fontSize: '.78rem', marginTop: 8 }}>{memoryError}</p> : null}
        {memoryLoading ? <p className="muted" style={{ fontSize: '.8rem', marginTop: 12 }}>Loading memories…</p>
          : memoryItems.length === 0 ? <p className="muted" style={{ fontSize: '.8rem', marginTop: 12 }}>No saved memories yet.</p>
            : <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
              {memoryItems.map((item) => (
                <div key={item.id} style={{ display: 'grid', gap: 8, border: '1px solid var(--border)', borderRadius: 10, padding: 10 }}>
                  {editingMemoryId === item.id ? (
                    <>
                      <textarea className="textarea" rows={3} maxLength={1000} value={editingMemoryDraft} onChange={(e) => setEditingMemoryDraft(e.target.value)} />
                      <select className="input" style={{ width: 'auto' }} value={editingMemoryCategory} onChange={(e) => setEditingMemoryCategory(e.target.value)}>
                        <option value="preference">Preference</option><option value="project">Project</option><option value="workflow">Workflow</option><option value="other">Other</option>
                      </select>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="btn btn-primary btn-sm" disabled={!editingMemoryDraft.trim()} onClick={() => saveMemoryEdit(item.id)}>Save changes</button>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditingMemoryId(null)}>Cancel</button>
                      </div>
                    </>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                      <div>
                        <div className="muted" style={{ fontSize: '.7rem', textTransform: 'capitalize' }}>{item.category || 'preference'}</div>
                        <p style={{ fontSize: '.84rem', margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>{item.content}</p>
                      </div>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button type="button" className="mini-btn" title="Edit memory" aria-label="Edit memory" onClick={() => beginMemoryEdit(item)}><Icon name="edit" size={14} /></button>
                        <button type="button" className="mini-btn" title="Delete memory" aria-label="Delete memory" onClick={() => removeMemoryItem(item.id)}><Icon name="trash" size={14} /></button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>}
      </GlassCard>

      <GlassCard style={{ marginBottom: 14 }}>
        <h3 style={{ marginBottom: 4 }}>Appearance &amp; Customization</h3>
        <Row label="AETHER style" desc="20 luxury themes (10 dark + 10 light), 20 launchers, live customizer.">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => { location.hash = '#/themes'; }}>Open customizer</button>
        </Row>
        <Row label="Reduce motion"><Switch on={!motion} onClick={() => setMotion((v) => !v)} label="Reduce motion" /></Row>
        <Row label="Magical glow" desc="Subtle effects only."><Switch on={glow} onClick={() => setGlow((v) => !v)} label="Magical glow" /></Row>
      </GlassCard>

      <GlassCard style={{ marginBottom: 14 }}>
        <h3 style={{ marginBottom: 4 }}>App</h3>
        <Row
          label={pwaInstall.installed ? 'Installed app' : 'Install AETHER AI'}
          desc={pwaInstall.installed
            ? 'AETHER AI is running as an installed app.'
            : pwaInstall.canInstall
              ? 'Install this web app for a full-screen, app-like experience.'
              : 'If install is available, your browser will show an install option in its menu.'}
        >
          {pwaInstall.installed ? (
            <span className="badge">Installed</span>
          ) : (
            <button type="button" className="btn btn-primary btn-sm" onClick={installPWA} disabled={installingPWA}>
              <Icon name="download" size={13} /> {installingPWA ? 'Installing…' : 'Install app'}
            </button>
          )}
        </Row>
      </GlassCard>

      <GlassCard style={{ marginBottom: 14 }}>
        <NavigationGestures />
      </GlassCard>

      <GlassCard style={{ marginBottom: 14 }}>
        <h3 style={{ marginBottom: 4 }}>Privacy & Data</h3>
        <Row label="Your data" desc="Chat history is stored in your signed-in Supabase account when configured."><span className="badge">chat backend</span></Row>
        <Row label="Clear local data" desc="Removes local settings and cached UI state. Cloud data is not deleted."><button type="button" className="btn btn-outline btn-sm" onClick={clearLocalAetherData}>Clear</button></Row>
      </GlassCard>

      <GlassCard style={{ marginTop: 14 }}>
        <h3 style={{ marginBottom: 4 }}>Backend & Database</h3>
        <SupabaseStatus />
        <div style={{ marginTop: 8 }}><OwnerBadge /></div>
      </GlassCard>
    </div>
  );
}