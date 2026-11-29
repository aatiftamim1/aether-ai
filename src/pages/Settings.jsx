import React, { useState } from 'react';
import SupabaseStatus from '../components/SupabaseStatus.jsx';
import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import { MODELS } from '../data/navigation.js';
import { supabase, supabaseConfigured } from '../services/supabase.js';

function Row({ label, desc, children }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 0', borderTop: '1px solid var(--border)' }}>
      <div><div style={{ fontWeight: 500, fontSize: '.9rem' }}>{label}</div>{desc ? <div className="muted" style={{ fontSize: '.78rem' }}>{desc}</div> : null}</div>
      {children}
    </div>
  );
}

function Switch({ on, onClick }) { return <button className={`switch ${on ? 'on' : ''}`} onClick={onClick} aria-pressed={on} />; }

const SKEY = 'aether.settings';
function loadS() { try { return JSON.parse(localStorage.getItem(SKEY) || '{}'); } catch { return {}; } }

export default function Settings({ theme, onThemeChange, model, onModelChange }) {
  const saved = loadS();
  const [memory, setMemory] = useState(saved.memory ?? true);
  const [notif, setNotif] = useState(saved.notif ?? true);
  const [motion, setMotion] = useState(saved.motion ?? true);
  const [glow, setGlow] = useState(saved.glow ?? true);
  const [accountEmail, setAccountEmail] = useState('');
  React.useEffect(() => { if (supabaseConfigured() && supabase) supabase.auth.getUser().then(({ data }) => setAccountEmail(data.user?.email || '')); }, []);
  // persist (Project 2 §11; Project 3 syncs server-side)
  React.useEffect(() => {
    try { localStorage.setItem(SKEY, JSON.stringify({ memory, notif, motion, glow })); } catch {}
    document.documentElement.style.setProperty('--glow-strength', glow ? '1' : '0');
    document.documentElement.classList.toggle('reduce-motion', !motion);
  }, [memory, notif, motion, glow]);

  return (
    <div className="page page-transition">
      <PageHeader icon="settings" title="Settings" subtitle="Account, AI, appearance, privacy." />

      <GlassCard style={{ marginBottom: 14 }}>
        <h3 style={{ marginBottom: 4 }}>Account</h3>
        <Row label={accountEmail || 'Signed-in account'} desc="Supabase Auth session">
          {supabaseConfigured() ? <button className="btn btn-outline btn-sm" onClick={() => supabase?.auth.signOut()}>Sign out</button> : <span className="badge">Local demo</span>}
        </Row>
      </GlassCard>

      <GlassCard style={{ marginBottom: 14 }}>
        <h3 style={{ marginBottom: 4 }}>AI</h3>
        <Row label="Default model" desc="Used for new conversations.">
          <select className="input" style={{ width: 'auto' }} value={model} onChange={(e) => onModelChange(e.target.value)}>
            {MODELS.map((m) => <option key={m}>{m}</option>)}
          </select>
        </Row>
        <Row label="Memory" desc="Let Aether remember preferences."><Switch on={memory} onClick={() => setMemory((v) => !v)} /></Row>
        <Row label="Notifications"><Switch on={notif} onClick={() => setNotif((v) => !v)} /></Row>
      </GlassCard>

      <GlassCard style={{ marginBottom: 14 }}>
        <h3 style={{ marginBottom: 4 }}>Appearance</h3>
        <Row label="Theme" desc="20 premium presets.">
          <button className="btn btn-ghost btn-sm" onClick={() => (location.hash = '#/themes')}><Icon name="palette" size={14} /> Open gallery</button>
        </Row>
        <Row label="Reduce motion"><Switch on={!motion} onClick={() => setMotion((v) => !v)} /></Row>
        <Row label="Magical glow" desc="Subtle effects only."><Switch on={glow} onClick={() => setGlow((v) => !v)} /></Row>
      </GlassCard>

      <GlassCard style={{ marginBottom: 14 }}>
        <h3 style={{ marginBottom: 4 }}>Privacy & Data</h3>
        <Row label="Your data" desc="Chat history is stored in your signed-in Supabase account when configured."><span className="badge">chat backend</span></Row>
        <Row label="Clear local data"><button className="btn btn-outline btn-sm">Clear</button></Row>
      </GlassCard>

      <GlassCard>
        <h3 style={{ marginBottom: 4 }}>Subscription</h3>
        <Row label="Current plan" desc="Free"><button className="btn btn-primary btn-sm"><Icon name="crown" size={14} /> Upgrade</button></Row>
      </GlassCard>

      <GlassCard style={{ marginTop: 14 }}>
        <h3 style={{ marginBottom: 4 }}>Backend & Database</h3>
        <SupabaseStatus />
      </GlassCard>
    </div>
  );
}
