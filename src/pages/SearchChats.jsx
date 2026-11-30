import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import { listConversations, searchConversations } from '../services/chatService.js';

export default function SearchChats() {
  const [q, setQ] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(q), 250);
    return () => clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    (async () => {
      try {
        const rows = debouncedQuery.trim()
          ? await searchConversations(debouncedQuery)
          : await listConversations();
        if (!cancelled) setResults(rows);
      } catch (searchError) {
        if (!cancelled) setError(searchError?.message || 'Search failed. Please try again.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [debouncedQuery]);

  return (
    <div className="page page-transition">
      <PageHeader icon="search" title="Search Chats" subtitle="Find any conversation across your history." />
      <div className="field">
        <input className="input" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search conversations…" aria-label="Search conversations" />
      </div>
      <GlassCard>
        {loading ? <p className="muted" style={{ padding: 10 }}>Searching…</p>
          : error ? (
            <p className="muted" style={{ padding: 10, color: 'var(--danger)' }}>{error}</p>
          ) : (
            <div className="chat-list">
              {results.map((c) => (
                <button key={c.id} className="chat-row" style={{ padding: 10 }} onClick={() => { location.hash = `#/home?chat=${encodeURIComponent(c.id)}`; }} title="Open conversation">
                  <Icon name={c.pinned ? 'pin' : 'message'} size={16} className="row-icon" />
                  <span className="chat-title">{c.title || 'New Chat'}</span>
                  {c.archived ? <span className="badge">archived</span> : null}
                  {c.pinned ? <span className="badge">pinned</span> : null}
                </button>
              ))}
              {results.length === 0 ? (
                <div className="muted" style={{ padding: 10 }}>
                  {debouncedQuery.trim() ? `No conversations match “${debouncedQuery.trim()}”.` : 'No conversations yet. Start a new chat from the sidebar.'}
                </div>
              ) : null}
            </div>
          )}
      </GlassCard>
    </div>
  );
}
