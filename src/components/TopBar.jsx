import { useCallback, useState } from 'react';
import Icon from './Icon.jsx';
import Dropdown, { DropdownItem, DropdownSep } from './Dropdown.jsx';
import { MODELS } from '../data/navigation.js';
import { memo } from 'react';

function activeChatId() {
  const match = (typeof location !== 'undefined' ? location.hash : '').match(/chat=([^&]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

function TopBar({ title, onToggleSidebar, model, onModelChange, showModel = true, onNewChat, onToggleInspector, inspectorOpen = false }) {
  const [shareMsg, setShareMsg] = useState('');
  const handleShare = useCallback(async () => {
    const id = activeChatId();
    if (!id) { setShareMsg('Open a conversation first.'); setTimeout(() => setShareMsg(''), 1800); return; }
    const url = `${location.origin}${location.pathname}#/home?chat=${encodeURIComponent(id)}`;
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(url);
      else {
        const ta = document.createElement('textarea'); ta.value = url; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
      }
      setShareMsg('Link copied');
    } catch {
      setShareMsg('Could not copy link');
    }
    setTimeout(() => setShareMsg(''), 1800);
  }, []);

  return (
    <header className="topbar">
      <button className="icon-btn" onClick={onToggleSidebar} aria-label="Toggle sidebar" title="Toggle sidebar">
        <Icon name="menu" size={19} />
      </button>
      <span className="topbar-title">{title}</span>

      {showModel ? (
        <Dropdown
          triggerClass="dropdown-trigger model-select topbar-model" label="Model selector"
          trigger={<><Icon name="sparkles" size={14} /> {model} <Icon name="chevron-down" size={13} /></>}
        >
          {MODELS.map((m) => (
            <DropdownItem key={m} active={m === model} onClick={() => onModelChange?.(m)}>{m}</DropdownItem>
          ))}
        </Dropdown>
      ) : null}

      {showModel ? (
        <button
          className="icon-btn"
          title="Toggle temporary chat"
          aria-label="Toggle temporary chat"
          onClick={() => window.dispatchEvent(new CustomEvent('aether:chat-action', { detail: { action: 'temporary' } }))}
        >
          <Icon name="message" size={17} />
        </button>
      ) : null}

      <button
        className={`icon-btn hide-mobile ${inspectorOpen ? 'active' : ''}`}
        title="Toggle context inspector"
        aria-label="Toggle context inspector"
        aria-pressed={inspectorOpen}
        onClick={onToggleInspector}
      >
        <Icon name="layout" size={17} />
      </button>

      <button className="icon-btn hide-desktop" title="New chat" aria-label="New chat" onClick={onNewChat}>
        <Icon name="plus" size={18} />
      </button>

      <button className="icon-btn" title="Copy link to this conversation" aria-label="Share" onClick={handleShare}>
        <Icon name="share" size={18} />
      </button>
      {shareMsg ? <span className="muted" style={{ fontSize: '.72rem', marginLeft: 6 }}>{shareMsg}</span> : null}

      <Dropdown trigger={<Icon name="more" size={18} />} triggerClass="icon-btn" label="More options" align="right">
        <DropdownItem icon="message" onClick={() => window.dispatchEvent(new CustomEvent('aether:chat-action', { detail: { action: 'rename' } }))}>Rename</DropdownItem>
        <DropdownItem icon="pin" onClick={() => window.dispatchEvent(new CustomEvent('aether:chat-action', { detail: { action: 'pin' } }))}>Pin conversation</DropdownItem>
        <DropdownItem icon="bookmark" onClick={() => window.dispatchEvent(new CustomEvent('aether:chat-action', { detail: { action: 'save' } }))}>Save last reply</DropdownItem>
        <DropdownItem icon="share" onClick={handleShare}>Share</DropdownItem>
        <DropdownSep />
        <DropdownItem icon="trash" danger onClick={() => window.dispatchEvent(new CustomEvent('aether:chat-action', { detail: { action: 'delete' } }))}>Delete conversation</DropdownItem>
      </Dropdown>
    </header>
  );
}

export default memo(TopBar);
