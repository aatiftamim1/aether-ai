import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import Icon from './Icon.jsx';
import { NAVIGATION } from '../data/navigation.js';
import { listConversations } from '../services/chatService.js';

function NavItem({ item, activeRoute, onNavigate }) {
  const active = item.route === activeRoute && !item.action;
  return (
    <button
      type="button"
      className={`nav-item ${active ? 'active' : ''}`}
      onClick={() => onNavigate(item)}
      title={item.label}
      aria-current={active ? 'page' : undefined}
    >
      <span className="nav-icon"><Icon name={item.icon} size={18} /></span>
      <span className="nav-label">{item.label}</span>
    </button>
  );
}

function NavGroup({ group, activeRoute, onNavigate }) {
  const [open, setOpen] = useState(true);
  return (
    <div className={`nav-group ${open ? 'open' : ''}`}>
      <button type="button" className="nav-item" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="nav-icon"><Icon name={open ? 'chevron-down' : 'chevron-right'} size={16} /></span>
        <span className="nav-label section-label" style={{ padding: 0 }}>{group.label}</span>
      </button>
      {open ? (
        <div className="nav-children">
          {group.children.map((c) => <NavItem key={c.id} item={c} activeRoute={activeRoute} onNavigate={onNavigate} />)}
        </div>
      ) : null}
    </div>
  );
}

function Sidebar({ activeRoute, onNavigate, collapsed, onToggleCollapse, onNewChat }) {
  const [query, setQuery] = useState('');
  const [convs, setConvs] = useState([]);
  const q = query.trim().toLowerCase();

  const refreshConversations = useCallback(async () => {
    try { setConvs(await listConversations()); } catch { setConvs([]); }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try { const rows = await listConversations(); if (active) setConvs(rows); }
      catch { if (active) setConvs([]); }
    })();
    return () => { active = false; };
  }, [refreshConversations]);

  const live = useMemo(() => convs.filter((c) => !c.temporary && !c.archived), [convs]);
  const pinned = useMemo(() => live.filter((c) => c.pinned && (c.title || '').toLowerCase().includes(q)).map((c) => c.title), [live, q]);
  const recent = useMemo(() => [...live].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .filter((c) => !c.pinned && (c.title || '').toLowerCase().includes(q)).slice(0, 8).map((c) => c.title), [live, q]);
  // real folders derived from conversations; no hardcoded list
  const folders = useMemo(() => Array.from(new Set(live.map((c) => c.folder).filter(Boolean))).sort(), [live]);

  // top-level items (New Chat handled by dedicated button; Search Chats rendered)
  const topItems = NAVIGATION.filter((n) => !n.type && n.id !== 'new-chat');
  const groups = NAVIGATION.filter((n) => n.type === 'group');

  return (
    <aside className="sidebar" aria-label="Sidebar navigation">
      <div className="brand">
        <span className="brand-mark"><Icon name="sparkles" size={16} /></span>
        <span className="brand-text">
          AETHER AI
          <span className="brand-sub" style={{ display: 'block' }}>Luxury Fantasy</span>
        </span>
      </div>

      {/* New Chat */}
      <button type="button" className="new-chat" onClick={() => { onNewChat?.(); void refreshConversations(); }} title="New Chat">
        <Icon name="plus" size={17} /> <span className="nav-label">New Chat</span>
      </button>

      <div className="side-scroll">
        {/* Search Chats (nav) + filter conversations */}
        <NavItem item={{ id: 'search-chats', label: 'Search Chats', icon: 'search', route: 'search-chats' }} activeRoute={activeRoute} onNavigate={onNavigate} />
        <div className="side-search side-block" title="Filter conversations">
          <Icon name="search" size={15} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter chats…" aria-label="Filter conversations" className="nav-label" />
        </div>

        {/* Pinned conversations */}
        <section className="side-block">
          <div className="section-label">Pinned</div>
          <div className="chat-list">
            {pinned.map((c) => (
              <button key={c} type="button" className="chat-row" title={c}>
                <Icon name="pin" size={15} className="row-icon" /><span className="chat-title">{c}</span>
              </button>
            ))}
            {pinned.length === 0 ? <div className="chat-row muted">No pinned chats</div> : null}
          </div>
        </section>

        {/* Chat folders */}
        <section className="side-block">
          <div className="section-label">Folders</div>
          <div className="chat-list">
            {folders.map((f) => (
              <button key={f} type="button" className="folder-row" title={f}>
                <Icon name="folder" size={15} /> <span className="chat-title">{f}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Recent chat history */}
        <section className="side-block">
          <div className="section-label">Recent</div>
          <div className="chat-list">
            {recent.map((c) => (
              <button key={c} type="button" className="chat-row" title={c}>
                <Icon name="message" size={15} className="row-icon" /><span className="chat-title">{c}</span>
              </button>
            ))}
            {recent.length === 0 ? <div className="chat-row muted">No matching chats</div> : null}
          </div>
        </section>

        {/* Any extra top-level items */}
        {topItems.filter((i) => i.id !== 'search-chats').map((i) => <NavItem key={i.id} item={i} activeRoute={activeRoute} onNavigate={onNavigate} />)}

        {/* Expandable module navigation */}
        {groups.map((g) => <NavGroup key={g.label} group={g} activeRoute={activeRoute} onNavigate={onNavigate} />)}
      </div>

      <div className="side-footer">
        <button type="button" className="upgrade" title="Billing is not configured in this build" disabled>
          <Icon name="crown" size={16} /> <span className="nav-label">Upgrade plan</span>
        </button>
        <button type="button" className="profile" title="Profile & Settings" onClick={() => onNavigate({ route: 'settings' })}>
          <span className="avatar">A</span>
          <span className="nav-label" style={{ flex: 1, textAlign: 'left' }}>
            <span className="profile-name" style={{ display: 'block' }}>Aether User</span>
            <span className="profile-sub">Free plan</span>
          </span>
          <span className="nav-label"><Icon name="settings" size={16} /></span>
        </button>
      </div>

      <button
        type="button" className="icon-btn" onClick={onToggleCollapse}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand' : 'Collapse'}
        style={{ alignSelf: 'flex-end' }}
      >
        <Icon name={collapsed ? 'chevron-right' : 'chevron-left'} size={16} />
      </button>
    </aside>
  );
}

export default memo(Sidebar);
