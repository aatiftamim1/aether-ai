import { useCallback, useEffect, useMemo, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import {
  listConversations, renameConversation, deleteConversation,
  pinConversation, archiveConversation,
} from '../services/chatService.js';
import { notify } from '../services/notify.js';

const GROUP_ORDER = ['Pinned', 'Today', 'Yesterday', 'Previous 7 days', 'Previous 30 days', 'Older'];

function startOfDay(value) {
  const date = new Date(value);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function dayBucket(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'Older';
  const days = Math.round((startOfDay(Date.now()) - startOfDay(date)) / 86_400_000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days <= 7) return 'Previous 7 days';
  if (days <= 30) return 'Previous 30 days';
  return 'Older';
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString() : '';
}

export default function History() {
  const [convs, setConvs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setError('');
    try {
      setConvs(await listConversations());
    } catch (loadError) {
      setError(loadError?.message || 'Unable to load conversation history.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const onChanged = () => { void load(); };
    window.addEventListener('aether:conversations-changed', onChanged);
    return () => window.removeEventListener('aether:conversations-changed', onChanged);
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return convs.filter((c) => !q || String(c.title || '').toLowerCase().includes(q));
  }, [convs, query]);

  const groups = useMemo(() => {
    const buckets = new Map();
    for (const conv of filtered) {
      const key = conv.pinned ? 'Pinned' : dayBucket(conv.updatedAt || conv.createdAt);
      const list = buckets.get(key) || [];
      list.push(conv);
      buckets.set(key, list);
    }
    for (const list of buckets.values()) {
      list.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
    }
    return GROUP_ORDER.filter((key) => buckets.has(key)).map((key) => ({ label: key, items: buckets.get(key) }));
  }, [filtered]);

  const archived = useMemo(() => filtered.filter((c) => c.archived), [filtered]);
  const visibleGroups = useMemo(
    () => groups.map((group) => ({ ...group, items: group.items.filter((c) => !c.archived) })).filter((group) => group.items.length),
    [groups]
  );

  function open(conv) {
    location.hash = `#/home?chat=${encodeURIComponent(conv.id)}`;
  }

  async function run(id, action, successMessage) {
    setBusyId(id);
    setError('');
    try {
      await action();
      await load();
      if (successMessage) notify(successMessage, 'success');
    } catch (actionError) {
      const message = actionError?.message || 'Action failed.';
      setError(message);
      notify(message, 'error');
    } finally {
      setBusyId(null);
    }
  }

  function beginRename(conv) {
    setEditingId(conv.id);
    setDraft(conv.title || 'New Chat');
  }

  async function submitRename(conv) {
    const title = draft.trim() || 'New Chat';
    setEditingId(null);
    if (title === conv.title) return;
    await run(conv.id, () => renameConversation(conv.id, title), 'Conversation renamed');
  }

  async function remove(conv) {
    if (!window.confirm(`Delete “${conv.title || 'New Chat'}” and all of its messages? This cannot be undone.`)) return;
    await run(conv.id, () => deleteConversation(conv.id), 'Conversation deleted');
  }

  function renderRow(conv) {
    const busy = busyId === conv.id;
    return (
      <div key={conv.id} className="chat-row" style={{ cursor: 'default', gap: 8 }}>
        {editingId === conv.id ? (
          <>
            <input
              className="input" style={{ flex: 1, minWidth: 0 }} value={draft} autoFocus
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') void submitRename(conv); if (e.key === 'Escape') setEditingId(null); }}
            />
            <button className="mini-btn" title="Save name" disabled={busy} onClick={() => void submitRename(conv)}><Icon name="check" size={13} /></button>
            <button className="mini-btn" title="Cancel" onClick={() => setEditingId(null)}><Icon name="x" size={13} /></button>
          </>
        ) : (
          <>
            <Icon name={conv.pinned ? 'pin' : 'message'} size={15} className="row-icon" />
            <button
              type="button" className="chat-title" style={{ textAlign: 'left', background: 'none', color: 'inherit', font: 'inherit' }}
              title={`Open ${conv.title || 'New Chat'}`} onClick={() => open(conv)}
            >
              {conv.title || 'New Chat'}
            </button>
            <span className="muted" style={{ fontSize: '.7rem', whiteSpace: 'nowrap' }}>{formatDate(conv.updatedAt)}</span>
            <button className="mini-btn" title="Rename" onClick={() => beginRename(conv)}><Icon name="edit" size={13} /></button>
            <button
              className="mini-btn" title={conv.pinned ? 'Unpin' : 'Pin'} aria-pressed={conv.pinned} disabled={busy}
              onClick={() => void run(conv.id, () => pinConversation(conv.id, !conv.pinned), conv.pinned ? 'Conversation unpinned' : 'Conversation pinned')}
            >
              <Icon name="pin" size={13} />
            </button>
            <button
              className="mini-btn" title={conv.archived ? 'Restore' : 'Archive'} disabled={busy}
              onClick={() => void run(conv.id, () => archiveConversation(conv.id, !conv.archived), conv.archived ? 'Conversation restored' : 'Conversation archived')}
            >
              <Icon name="library" size={13} />
            </button>
            <button className="mini-btn" title="Delete" disabled={busy} onClick={() => void remove(conv)}><Icon name="trash" size={13} /></button>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="page page-transition">
      <PageHeader icon="history" title="History" subtitle="Your past conversations — open, rename, pin, archive or delete." />

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        <input className="input" style={{ maxWidth: 280 }} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter conversations…" />
        <button className={`btn btn-outline btn-sm ${showArchived ? 'active' : ''}`} onClick={() => setShowArchived((v) => !v)} aria-pressed={showArchived}>
          <Icon name="library" size={13} /> {showArchived ? 'Hide archived' : `Archived (${archived.length})`}
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => void load()}><Icon name="refresh" size={13} /> Refresh</button>
      </div>

      {error ? <p className="muted" style={{ color: 'var(--danger)', marginBottom: 12 }}>{error}</p> : null}

      {loading ? (
        <GlassCard><p className="muted">Loading history…</p></GlassCard>
      ) : visibleGroups.length === 0 ? (
        <GlassCard>
          <p className="muted">No conversations yet. Start a new chat from the sidebar.</p>
        </GlassCard>
      ) : visibleGroups.map((group) => (
        <GlassCard key={group.label} style={{ marginBottom: 14 }}>
          <h3 style={{ marginBottom: 8 }}>{group.label} <span className="badge">{group.items.length}</span></h3>
          <div className="chat-list">{group.items.map(renderRow)}</div>
        </GlassCard>
      ))}

      {showArchived ? (
        <GlassCard style={{ marginTop: 14 }}>
          <h3 style={{ marginBottom: 8 }}>Archived <span className="badge">{archived.length}</span></h3>
          {archived.length
            ? <div className="chat-list">{archived.map(renderRow)}</div>
            : <p className="muted" style={{ fontSize: '.85rem' }}>No archived conversations.</p>}
        </GlassCard>
      ) : null}
    </div>
  );
}
