import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import React, { useState } from 'react';
import { HISTORY_ITEMS } from '../data/mockData.js';
import { listConversations } from '../services/chatService.js';

export default function History() {
  const [convs, setConvs] = useState([]);
  React.useEffect(() => { listConversations().then(setConvs).catch(() => {}); }, []);
  const groups = convs.length ? [{ label: 'Conversations', items: convs.map((c) => c.title) }] : [];
  return (
    <div className="page page-transition">
      <PageHeader icon="history" title="History" subtitle="Your past conversations." />
      {groups.length ? groups.map((g) => (
        <GlassCard key={g.label} style={{ marginBottom: 14 }}>
          <h3 style={{ marginBottom: 8 }}>{g.label} <span className="badge">{g.items.length}</span></h3>
          <div className="chat-list">
            {g.items.map((c, i) => (<button key={i} className="chat-row" onClick={() => { const match = convs.find((item) => item.title === c); if (match) location.hash = `#/home?chat=${encodeURIComponent(match.id)}`; }} title="Open conversation"><Icon name="message" size={15} className="row-icon" /><span className="chat-title">{c}</span></button>))}
          </div>
        </GlassCard>
      )) : (
        <>
          <p className="muted" style={{ marginBottom: 12 }}>Abhi koi saved conversation nahi. (No fake data.) Groups:</p>
          {HISTORY_ITEMS.map((group) => (<GlassCard key={group} style={{ marginBottom: 10 }}><h3>{group}</h3></GlassCard>))}
        </>
      )}
    </div>
  );
}
