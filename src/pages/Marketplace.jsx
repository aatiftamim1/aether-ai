
import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import { listAgents } from '../services/agentService.js';

export default function Marketplace() {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => { let active=true; listAgents().then((rows)=>{ if(active) setAgents(rows||[]); }).catch((e)=>{ if(active) setError(e?.message||'Agent catalog unavailable.'); }).finally(()=>{ if(active) setLoading(false); }); return ()=>{ active=false; }; }, []);
  return <div className="page page-transition">
    <PageHeader icon="store" title="Marketplace" subtitle="Discover and manage agents available to your account." note="Only real saved agents are shown; public publishing/catalog integration is not connected." action={<a className="btn btn-outline btn-sm" href="#/agents"><Icon name="bot" size={14}/> Agent Studio</a>}/>
    {error ? <GlassCard><p role="alert">{error}</p></GlassCard> : null}
    {loading ? <GlassCard><p className="muted">Loading your agent catalog…</p></GlassCard> : agents.length ? <div className="grid">{agents.map((agent)=> <GlassCard key={agent.id}><div className="dashboard-section-head"><h3>{agent.name}</h3><span className="badge">Saved agent</span></div><p className="card-desc">{agent.description || agent.instructions || 'No description provided.'}</p><a className="btn btn-outline btn-sm" href="#/agents">Open Agents</a></GlassCard>)}</div> : <GlassCard><div className="dashboard-empty"><Icon name="store" size={22}/><h3>No marketplace listings available</h3><p>No public marketplace service is connected yet. Your existing agents remain available in Agent Studio.</p><a className="btn btn-primary btn-sm" href="#/agents">Open Agent Studio</a></div></GlassCard>}
  </div>;
}
