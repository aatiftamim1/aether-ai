import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import Icon from './Icon.jsx';
import { NAVIGATION } from '../data/navigation.js';
import { listConversations, cleanupEmptyConversations, pinConversation, deleteConversation } from '../services/chatService.js';
import { listLibraryItems, getLibraryFileUrl } from '../services/libraryService.js';
import { supabase, supabaseConfigured } from '../services/supabase.js';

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

function activeChatFromHash() {
  const match = (typeof location !== 'undefined' ? location.hash : '').match(/chat=([^&]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

function Sidebar({ activeRoute, onNavigate, collapsed, onToggleCollapse, onNewChat }) {
  const [query, setQuery] = useState('');
  const [folderFilter, setFolderFilter] = useState(null);
  const [convs, setConvs] = useState([]);
  const [library, setLibrary] = useState([]);
  const [profile, setProfile] = useState({ name: 'Aether User', email: '' });
  const [activeChatId, setActiveChatId] = useState(activeChatFromHash);
  const q = query.trim().toLowerCase();

  const refreshConversations = useCallback(async () => {
    try { setConvs(await listConversations()); } catch { setConvs([]); }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try { await cleanupEmptyConversations(); } catch { /* safe */ }
      try { const rows = await listConversations(); if (active) setConvs(rows); }
      catch { if (active) setConvs([]); }
      try { const items = await listLibraryItems(); if (active) setLibrary(items); }
      catch { if (active) setLibrary([]); }
    })();
    return () => { active = false; };
  }, [refreshConversations]);

  const refreshLibrary = useCallback(async () => {
    try { setLibrary(await listLibraryItems()); } catch { setLibrary([]); }
  }, []);

  // Refresh when chat data changes anywhere in the app.
  useEffect(() => {
    const onChanged = () => { void refreshConversations(); void refreshLibrary(); };
    const onLibraryChanged = () => { void refreshLibrary(); };
    window.addEventListener('aether:library-changed', onLibraryChanged);
    const onHash = () => setActiveChatId(activeChatFromHash());
    window.addEventListener('aether:conversations-changed', onChanged);
    window.addEventListener('hashchange', onHash);
    return () => {
      window.removeEventListener('aether:conversations-changed', onChanged);
      window.removeEventListener('aether:library-changed', onLibraryChanged);
      window.removeEventListener('hashchange', onHash);
    };
  }, [refreshConversations]);

  // Real signed-in profile (name from Supabase user metadata, email as subtitle).
  useEffect(() => {
    if (!supabase || !supabaseConfigured()) return undefined;
    let active = true;
    const loadProfile = async () => {
      try {
        const { data } = await supabase.auth.getUser();
        const user = data?.user;
        if (!active || !user) return;
        setProfile({
          name: user.user_metadata?.full_name || (user.email || '').split('@')[0] || 'Aether User',
          email: user.email || '',
        });
      } catch { /* keep defaults */ }
    };
    void loadProfile();
    const onChanged = () => { void loadProfile(); };
    const { data: listener } = supabase.auth.onAuthStateChange(() => { void loadProfile(); });
    window.addEventListener('aether:profile-changed', onChanged);
    return () => {
      active = false;
      window.removeEventListener('aether:profile-changed', onChanged);
      listener?.subscription?.unsubscribe?.();
    };
  }, []);

  const openChat = useCallback((id) => {
    onNavigate({ route: 'home' });
    location.hash = `#/home?chat=${encodeURIComponent(id)}`;
    setActiveChatId(id);
  }, [onNavigate]);

  const live = useMemo(() => convs.filter((c) => !c.temporary && !c.archived), [convs]);
  const matches = useCallback((c) => (c.title || '').toLowerCase().includes(q), [q]);
  const inFolder = useCallback((c) => !folderFilter || c.folder === folderFilter, [folderFilter]);
  const pinned = useMemo(() => live.filter((c) => c.pinned && matches(c) && inFolder(c)), [live, matches, inFolder]);
  const recent = useMemo(() => [...live]
    .filter((c) => !c.pinned && matches(c) && inFolder(c) && c.title !== 'New Chat')
    .sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0))
    .slice(0, 8), [live, matches, inFolder]);
  const folders = useMemo(() => Array.from(new Set(live.map((c) => c.folder).filter(Boolean))).sort(), [live]);

  // top-level items (New Chat handled by dedicated button; Search Chats rendered)
  const topItems = NAVIGATION.filter((n) => !n.type && n.id !== 'new-chat');
  const groups = NAVIGATION.filter((n) => n.type === 'group');

  const renderChatRow = (c) => (
    <div key={c.id} className={`chat-row-wrap ${activeChatId === c.id ? 'active' : ''}`}>
      <button
        type="button"
        className={`chat-row ${activeChatId === c.id ? 'active' : ''}`}
        title={c.title || 'New Chat'}
        aria-current={activeChatId === c.id ? 'page' : undefined}
        onClick={() => openChat(c.id)}
      >
        <Icon name={c.pinned ? 'pin' : 'message'} size={15} className="row-icon" />
        <span className="chat-title">{c.title || 'New Chat'}</span>
      </button>
      <div className="chat-row-actions">
        <button type="button" className="mini-btn" title="Pin" onClick={(e) => { e.stopPropagation(); pinConversation(c.id, !c.pinned).then(() => { void refreshConversations(); }).catch(() => {}); }}>
          <Icon name="pin" size={12} />
        </button>
        <button type="button" className="mini-btn" title="Delete" onClick={(e) => { e.stopPropagation(); if (window.confirm(`Delete “${c.title || 'New Chat'}”?`)) deleteConversation(c.id).then(() => { void refreshConversations(); }).catch(() => {}); }}>
          <Icon name="trash" size={12} />
        </button>
      </div>
    </div>
  );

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
            {pinned.map(renderChatRow)}
            {pinned.length === 0 ? <div className="chat-row muted">No pinned chats</div> : null}
          </div>
        </section>

        {/* Chat folders */}
        {folders.length ? (
          <section className="side-block">
            <div className="section-label">Folders</div>
            <div className="chat-list">
              {folders.map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`folder-row ${folderFilter === f ? 'active' : ''}`}
                  title={folderFilter === f ? `Clear ${f} filter` : `Filter by ${f}`}
                  onClick={() => setFolderFilter((current) => (current === f ? null : f))}
                >
                  <Icon name="folder" size={15} /> <span className="chat-title">{f}</span>
                  {folderFilter === f ? <Icon name="x" size={12} /> : null}
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {/* Recent chat history */}
        <section className="side-block">
          <div className="section-label">
            Recent
            {folderFilter ? <button className="mini-btn" title="Clear folder filter" onClick={() => setFolderFilter(null)} style={{ marginLeft: 6 }}><Icon name="x" size={11} /></button> : null}
          </div>
          <div className="chat-list">
            {recent.map(renderChatRow)}
            {recent.length === 0 ? <div className="chat-row muted">{q || folderFilter ? 'No matching chats' : 'No chats yet'}</div> : null}
          </div>
        </section>

        {/* Saved artifacts — images and files created in chat */}
        {library.length ? (
          <section className="side-block">
            <div className="section-label">Saved images</div>
            <div className="chat-list">
              {library.filter((item) => item.kind === 'image' || String(item.type || '').startsWith('image/')).slice(0, 6).map((item) => (
                <button key={item.id} type="button" className="chat-row" title={item.name} onClick={async () => {
                  try {
                    const url = await getLibraryFileUrl(item);
                    if (url) window.open(url, '_blank', 'noopener');
                  } catch { /* ignore */ }
                }}>
                  <Icon name="image" size={15} className="row-icon" />
                  <span className="chat-title">{item.name}</span>
                </button>
              ))}
              {library.filter((item) => item.kind === 'image' || String(item.type || '').startsWith('image/')).length === 0 ? <div className="chat-row muted">No saved images</div> : null}
            </div>
          </section>
        ) : null}

        {library.some((item) => !(item.kind === 'image' || String(item.type || '').startsWith('image/'))) ? (
          <section className="side-block">
            <div className="section-label">Saved files</div>
            <div className="chat-list">
              {library.filter((item) => !(item.kind === 'image' || String(item.type || '').startsWith('image/'))).slice(0, 6).map((item) => (
                <button key={item.id} type="button" className="chat-row" title={item.name} onClick={async () => {
                  try {
                    const url = await getLibraryFileUrl(item);
                    if (url) { const a = document.createElement('a'); a.href = url; a.download = item.name; a.rel = 'noopener'; a.click(); }
                  } catch { /* ignore */ }
                }}>
                  <Icon name="library" size={15} className="row-icon" />
                  <span className="chat-title">{item.name}</span>
                </button>
              ))}
            </div>
          </section>
        ) : null}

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
          <span className="avatar">{(profile.name || 'A').trim().charAt(0).toUpperCase()}</span>
          <span className="nav-label" style={{ flex: 1, textAlign: 'left' }}>
            <span className="profile-name" style={{ display: 'block' }}>{profile.name}</span>
            <span className="profile-sub">{profile.email || (supabaseConfigured() ? 'Signed in' : 'Local demo')}</span>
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
