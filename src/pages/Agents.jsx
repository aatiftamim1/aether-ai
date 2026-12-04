import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import {
  listAgents, createAgent, updateAgent, duplicateAgent, deleteAgent, setDefaultAgent,
  VOICES, AGENT_TOOLS, AGENT_MODELS,
} from '../services/agentService.js';
import { listAgentRuns } from '../services/agentRunHistory.js';

// AI Agent Builder (Project 2) — local-first; Project 3 adds server persistence.
function AgentForm({ agent, onSave, onCancel }) {
  const [f, setF] = useState({
    name: agent?.name || '', avatar: agent?.avatar || '✦', personality: agent?.personality || '',
    instructions: agent?.instructions || '', model: agent?.model || AGENT_MODELS[0],
    voice: agent?.voice || VOICES[0], memoryEnabled: agent?.memoryEnabled ?? true, tools: agent?.tools || [],
  });
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const toggleTool = (t) => setF((s) => ({ ...s, tools: s.tools.includes(t) ? s.tools.filter((x) => x !== t) : [...s.tools, t] }));

  return (
    <form className="card glass" style={{ padding: 16, marginBottom: 16 }} onSubmit={(e) => { e.preventDefault(); onSave(f); }}>
      <h3 style={{ marginBottom: 12 }}>{agent ? 'Edit agent' : 'Create custom AI agent'}</h3>

      <div className="grid" style={{ gridTemplateColumns: '90px 1fr', alignItems: 'end' }}>
        <div className="field"><label>Avatar</label><input className="input" value={f.avatar} onChange={(e) => set('avatar')(e.target.value)} maxLength={4} /></div>
        <div className="field"><label>Name</label><input className="input" value={f.name} onChange={(e) => set('name')(e.target.value)} placeholder="Agent name" required /></div>
      </div>

      <div className="field"><label>Personality</label><input className="input" value={f.personality} onChange={(e) => set('personality')(e.target.value)} placeholder="e.g. concise, magical, rigorous" /></div>
      <div className="field"><label>Custom instructions</label><textarea className="textarea" value={f.instructions} onChange={(e) => set('instructions')(e.target.value)} placeholder="How should this agent behave?" /></div>

      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div className="field"><label>Model</label>
          <select className="input" value={f.model} onChange={(e) => set('model')(e.target.value)}>{AGENT_MODELS.map((m) => <option key={m}>{m}</option>)}</select></div>
        <div className="field"><label>Voice</label>
          <select className="input" value={f.voice} onChange={(e) => set('voice')(e.target.value)}>{VOICES.map((v) => <option key={v}>{v}</option>)}</select>
          <p className="muted" style={{ fontSize: '.72rem', marginTop: 4 }}>Saved for agent profile. Voice playback/runtime is not active in this build.</p></div>
      </div>

      <div className="field">
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <button type="button" className={`switch ${f.memoryEnabled ? 'on' : ''}`} onClick={() => set('memoryEnabled')(!f.memoryEnabled)} aria-pressed={f.memoryEnabled} />
          Memory settings (remember preferences)
        </label>
      </div>

      <div className="field"><label>Tools</label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {AGENT_TOOLS.map((t) => (
            <button type="button" key={t} className={`chip ${f.tools.includes(t) ? 'on' : ''}`} onClick={() => toggleTool(t)} aria-pressed={f.tools.includes(t)}>{t}</button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <button type="submit" className="btn btn-primary btn-sm"><Icon name="check" size={14} /> {agent ? 'Save' : 'Create agent'}</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export default function Agents() {
  const [agents, setAgents] = useState([]);
  const [editing, setEditing] = useState(null); // null | 'new' | agent
  const [loadError, setLoadError] = useState('');
  const [busyAction, setBusyAction] = useState('');
  const [runs, setRuns] = useState([]);
  const [runsState, setRunsState] = useState('loading');
  const refresh = async () => { const rows = await listAgents(); setAgents(rows); return rows; };
  useEffect(() => { refresh().catch((e) => setLoadError(e?.message || 'Unable to load agents.')); }, []);
  useEffect(() => {
    let active = true;
    listAgentRuns()
      .then(({ userId, runs: rows }) => {
        if (!active) return;
        setRuns(rows);
        setRunsState(userId ? 'ready' : 'signed-out');
      })
      .catch(() => { if (active) setRunsState('error'); });
    return () => { active = false; };
  }, []);

  async function onSave(data) {
    try {
      if (editing && editing !== 'new') await updateAgent(editing.id, data); else await createAgent(data);
      setEditing(null); setLoadError(''); await refresh();
    } catch (e) { setLoadError(e?.message || 'Unable to save agent.'); }
  }

  function chatWithAgent(id) {
    try { localStorage.setItem('aether.selectedAgent', id); } catch { /* ignore */ }
    window.location.hash = '#/home';
  }

  async function runAction(key, fn) {
    setBusyAction(key);
    setLoadError('');
    try { await fn(); }
    catch (e) { setLoadError(e?.message || 'Agent action failed.'); }
    finally { setBusyAction(''); }
  }

  return (
    <div className="page page-transition">
      <PageHeader icon="bot" title="AI Agents" subtitle="Create and manage custom magical agents."
        note="Saved to your Supabase account when signed in · Chat opens this agent in a real conversation"
        action={<button className="btn btn-primary btn-sm" onClick={() => setEditing('new')}><Icon name="plus" size={15} /> New Agent</button>} />

      {loadError ? <p className="muted" role="status" aria-live="polite">{loadError}</p> : null}
      {editing ? <AgentForm agent={editing === 'new' ? null : editing} onSave={onSave} onCancel={() => setEditing(null)} /> : null}

      {agents.length === 0 ? (
        <GlassCard><p className="muted">Koi agent nahi. “New Agent” se banayein. (Koi fake data nahi.)</p></GlassCard>
      ) : (
        <div className="grid">
          {agents.map((a) => (
            <GlassCard key={a.id}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <span className="avatar">{a.avatar || '✦'}</span>
                <div style={{ flex: 1 }}><h3>{a.name}</h3>
                  <span className="badge">{a.model}</span> {a.isDefault ? <span className="badge-accent badge">Default</span> : null}</div>
              </div>
              {a.personality ? <p className="card-desc" style={{ marginBottom: 4 }}>{a.personality}</p> : null}
              {a.instructions ? <p className="muted" style={{ fontSize: '.78rem', marginBottom: 6, maxHeight: 48, overflow: 'hidden' }}>{a.instructions}</p> : null}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 8 }}>
                <span className="badge">voice: {a.voice}</span>
                <span className="badge">memory: {a.memoryEnabled ? 'on' : 'off'}</span>
                {(a.tools || []).map((t) => <span key={t} className="badge">{t}</span>)}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button className="btn btn-primary btn-sm" onClick={() => chatWithAgent(a.id)}>Chat</button>
                <button className="btn btn-ghost btn-sm" onClick={() => setEditing(a)} disabled={!!busyAction}>Edit</button>
                <button className="btn btn-outline btn-sm" disabled={!!busyAction} onClick={() => runAction(`dup:${a.id}`, async () => { await duplicateAgent(a.id); await refresh(); })}>{busyAction === `dup:${a.id}` ? 'Duplicating…' : 'Duplicate'}</button>
                <button className="btn btn-outline btn-sm" disabled={!!busyAction || a.isDefault} onClick={() => runAction(`default:${a.id}`, async () => { await setDefaultAgent(a.id); await refresh(); })}>{busyAction === `default:${a.id}` ? 'Setting…' : a.isDefault ? 'Default' : 'Set default'}</button>
                <button className="btn btn-outline btn-sm" style={{ color: 'var(--danger)' }} disabled={!!busyAction} onClick={() => { if (!window.confirm(`Delete "${a.name}"? This cannot be undone.`)) return; runAction(`del:${a.id}`, async () => { await deleteAgent(a.id); await refresh(); }); }}>{busyAction === `del:${a.id}` ? 'Deleting…' : 'Delete'}</button>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      <GlassCard style={{ marginTop: 18 }}>
        <div className="dashboard-section-head">
          <div><h3>Recent agent runs</h3><p className="muted">Real execution summaries saved to your account.</p></div>
        </div>
        {runsState === 'loading' ? <p className="muted">Loading run history…</p> : null}
        {runsState === 'signed-out' ? <p className="muted">Sign in to see account execution history.</p> : null}
        {runsState === 'error' ? <p className="muted">Run history could not be loaded.</p> : null}
        {runsState === 'ready' && runs.length === 0 ? <p className="muted">No agent runs recorded yet. Use <strong>Chat</strong> on an agent to start a real run.</p> : null}
        {runs.length ? (
          <div className="chat-list" style={{ marginTop: 10 }}>
            {runs.slice(0, 10).map((run) => (
              <div key={run.id} className="chat-row" style={{ cursor: 'default' }}>
                <span className="badge" style={{ color: run.ok ? 'var(--accent)' : 'var(--danger)' }}>{run.ok ? 'ok' : 'error'}</span>
                <span className="chat-title">{run.agentName}</span>
                <span className="muted" style={{ fontSize: '.76rem' }}>{run.goal || 'No goal text'}</span>
                <span className="muted" style={{ fontSize: '.72rem' }}>{run.steps} steps · {run.toolCalls} tool calls</span>
              </div>
            ))}
          </div>
        ) : null}
      </GlassCard>
    </div>
  );
}
