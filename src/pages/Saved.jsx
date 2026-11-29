import React, { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import { listSaved, removeSaved } from '../services/savedService.js';
import { listConversations } from '../services/chatService.js';

export default function Saved() {
  const [saved, setSaved] = useState([]);
  const [pinned, setPinned] = useState([]);
  const [loadError, setLoadError] = useState('');
  const refresh = async () => { const rows = await listSaved(); setSaved(rows); };
  React.useEffect(() => { Promise.all([refresh(), listConversations().then((all) => setPinned(all.filter((c) => c.pinned)))]).catch((e) => setLoadError(e?.message || 'Unable to load saved items.')); }, []);

  return (
    <div className="page page-transition">
      <PageHeader icon="bookmark" title="Saved" subtitle="Bookmarked messages + pinned conversations." />
      {loadError ? <p className="muted">{loadError}</p> : null}

      <GlassCard style={{ marginBottom: 14 }}>
        <h3 style={{ marginBottom: 8 }}>Saved messages <span className="badge">{saved.length}</span></h3>
        {saved.length ? (
          <div className="chat-list">
            {saved.map((s) => (
              <div key={s.id} className="chat-row" style={{ cursor: 'default' }}>
                <Icon name="bookmark" size={15} className="row-icon" />
                <span className="chat-title">{s.content}</span>
                <button className="mini-btn" title="Remove" onClick={async () => { try { await removeSaved(s.id); await refresh(); } catch (e) { setLoadError(e?.message || 'Unable to remove saved item.'); } }}><Icon name="trash" size={13} /></button>
              </div>
            ))}
          </div>
        ) : <p className="muted" style={{ fontSize: '.85rem' }}>Koi saved message nahi. (No fake data.)</p>}
      </GlassCard>

      <GlassCard>
        <h3 style={{ marginBottom: 8 }}>Pinned conversations <span className="badge">{pinned.length}</span></h3>
        {pinned.length ? (
          <div className="chat-list">{pinned.map((c) => <div key={c.id} className="chat-row" style={{ cursor: 'default' }}><Icon name="pin" size={15} className="row-icon" /><span className="chat-title">{c.title}</span></div>)}</div>
        ) : <p className="muted" style={{ fontSize: '.85rem' }}>Koi pinned conversation nahi.</p>}
      </GlassCard>
    </div>
  );
}
