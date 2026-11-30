import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import { supabasePing, supabaseConfigured } from '../services/supabase.js';
import { useOwner } from '../hooks/useOwner.js';
import OwnerBadge from '../components/OwnerBadge.jsx';

// Owner Admin Dashboard (backend-deploy). Premium + responsive + honest.
// NOT a fake demo. Real has_owner() gate. NO fake stats/controls. NO secrets.
// Modules without a secure backend are clearly "Backend not implemented"/"Unavailable".
// NOT owner-only backend protection here; backend/RLS still enforce.
function Unavailable({ title, note }) {
  return (
    <GlassCard style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <Icon name="lock" size={16} /><h3>{title}</h3><span className="badge">Unavailable</span>
      </div>
      <p className="muted" style={{ fontSize: '.85rem' }}>{note}</p>
    </GlassCard>
  );
}

export default function OwnerAdmin() {
  const { status, isOwner, reason, refresh } = useOwner();
  const [db, setDb] = useState({ ok: false, reason: 'checking…' });
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState('');

  function checkDb() { setDb({ ok: false, reason: 'checking…' }); supabasePing().then(setDb).catch(() => setDb({ ok: false, reason: 'unreachable' })); }
  useEffect(() => { checkDb(); }, []);

  useEffect(() => {
    if (status !== 'owner' || !isOwner || !supabaseConfigured() || !supabase) return;
    let active = true;
    setStatsLoading(true);
    setStatsError('');
    supabase.rpc('owner_stats').then(({ data, error }) => {
      if (!active) return;
      if (error) { setStatsError(error.message); return; }
      if (data === null) { setStatsError('owner_stats() returned no data. Apply migration 0011 and confirm owner role.'); return; }
      setStats(data);
    }).catch((e) => { if (active) setStatsError(e?.message || 'Unable to load owner stats.'); })
      .finally(() => { if (active) setStatsLoading(false); });
    return () => { active = false; };
  }, [status, isOwner]);

  // gate: signed-out / non-owner / error never see admin
  if (status === 'loading') return <div className="page page-transition"><p className="muted">Checking owner access…</p></div>;
  if (status === 'signed-out') return <div className="page page-transition"><h2>Sign in required</h2><p className="muted">Owner Admin requires an authenticated session. Sign in first.</p></div>;
  if (status === 'error') return <div className="page page-transition"><h2>Couldn't verify access</h2><p className="muted">{reason}</p><button className="btn btn-outline btn-sm" onClick={refresh}>Retry</button></div>;
  if (!isOwner) return <div className="page page-transition"><h2>Owner only</h2><p className="muted">You don't have owner access. (`has_owner()` returned false.)</p></div>;

  return (
    <div className="page page-transition">
      <PageHeader icon="crown" title="Owner Admin" subtitle="Premium owner administration. Only real data; no fake."
        action={<OwnerBadge />} />

      {/* Overview — only actual available signals */}
      <h3 style={{ margin: '4px 0 10px' }}>Overview</h3>
      <div className="grid" style={{ marginBottom: 16 }}>
        <GlassCard className="stat">
          <span className="stat-label">Owner access</span>
          <span className="stat-value">✓</span>
          <span className="muted" style={{ fontSize: '.74rem' }}>has_owner() true</span>
        </GlassCard>
        <GlassCard className="stat">
          <span className="stat-label">Supabase</span>
          <span className="stat-value">{supabaseConfigured() ? (db.ok ? '✓' : '—') : '—'}</span>
          <span className="muted" style={{ fontSize: '.74rem' }}>{supabaseConfigured() ? db.reason : 'not configured'}</span>
          <button className="mini-btn" title="Re-check Supabase" aria-label="Re-check Supabase" onClick={checkDb} style={{ marginTop: 6 }}><Icon name="refresh" size={13} /></button>
        </GlassCard>
        <GlassCard className="stat">
          <span className="stat-label">AI provider</span>
          <span className="stat-value">—</span>
          <span className="muted" style={{ fontSize: '.74rem' }}>not verified (no key shown)</span>
        </GlassCard>
        <GlassCard className="stat">
          <span className="stat-label">Conversations</span>
          <span className="stat-value">{stats ? stats.conversations : '—'}</span>
          <span className="muted" style={{ fontSize: '.74rem' }}>{statsLoading ? 'loading…' : stats ? 'total' : 'apply migration 0011'}</span>
        </GlassCard>
      </div>

      {/* Premium sections; honest unavailable, no fake data/controls */}
      <h3 style={{ margin: '14px 0 10px' }}>Owner stats (migration 0011)</h3>
      <GlassCard style={{ marginBottom: 16 }}>
        {statsLoading ? <p className="muted">Loading owner stats…</p>
          : statsError ? <p className="muted" style={{ color: 'var(--danger)', fontSize: '.82rem' }}>{statsError}</p>
            : stats ? (
              <div className="grid">
                {Object.entries(stats).map(([key, value]) => (
                  <GlassCard key={key} className="stat">
                    <span className="stat-label">{key.replace(/_/g, ' ')}</span>
                    <span className="stat-value">{String(value)}</span>
                  </GlassCard>
                ))}
              </div>
            ) : <p className="muted" style={{ fontSize: '.82rem' }}>No stats yet. Apply migration 0011_owner_stats.sql via the Supabase SQL editor, then refresh.</p>}
      </GlassCard>

      <h3 style={{ margin: '4px 0 10px' }}>Sections</h3>
      <div className="grid" style={{ marginBottom: 16 }}>
        <GlassCard><div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Icon name="compass" size={16} /><h3>Overview</h3></div><p className="muted" style={{ fontSize: '.82rem' }}>Live signals above. totals/analytics need backend.</p></GlassCard>
      </div>

      <Unavailable title="User Management" note="Backend not implemented. No secure server-side user listing / no account changes. Not exposing users/secrets. (No delete/ban/suspend.)" />
      <Unavailable title="Owner Role Management" note="Backend not implemented. Roles managed server-side only. No self-grant. No last-owner change. No fake confirmation. (owner_roles applied; not modifying.)" />
      <Unavailable title="AI Provider Status (OpenRouter)" note="Provider key not shown. 'configured/not configured' can't be verified safely here; no real provider check. Models core/pro/light/vision not verified." />
      <Unavailable title="Usage Analytics" note="No usage/token/analytics backend. Not showing fake numbers. (chat_rate_limits exists but not admin-aggregated.)" />
      <Unavailable title="Security Center" note="RLS/jwt status partly known; not full audit UI. `has_owner` + RLS preserved. Advisor findings separate. No weakening." />
      <Unavailable title="Activity Audit Log" note="No owner-activity audit table/logging backend. Not faking logs. (Not printing secrets/private content.)" />
    </div>
  );
}
