import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import { listConversations, searchConversations } from '../services/chatService.js';

export default function SearchChats() {
  const [q, setQ] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [results, setResults] = useState([]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(q), 250);
    return () => clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    (async () => {
      try {
        const r = debouncedQuery.trim() ? await searchConversations(debouncedQuery) : await listConversations();
        if (!cancelled && !controller.signal.aborted) setResults(r);
      } catch {}
    })();
    return () => { cancelled = true; controller.abort(); };
  }, [debouncedQuery]);

  return (
    <div className="page page-transition">
      <PageHeader icon="search" title="Search Chats" subtitle="Find any conversation across your history." />
      <div className="field"><input className="input" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search conversations…" /></div>
      <GlassCard>
        <div className="chat-list">
          {results.map((c) => (
            <button key={c.id} className="chat-row" style={{ padding: 10 }} onClick={() => { location.hash = `#/home?chat=${encodeURIComponent(c.id)}`; }} title="Open conversation">
              <Icon name="message" size={16} className="row-icon" />
              <span className="chat-title">{c.title}</span>
              {c.pinned ? <span className="badge">pinned</span> : null}
            </button>
          ))}
          {results.length === 0 ? <div className="muted" style={{ padding: 10 }}>Koi matching conversation nahi. (No fake data.)</div> : null}
        </div>
      </GlassCard>
    </div>
  );
}
