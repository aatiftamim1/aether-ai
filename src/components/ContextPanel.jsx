import { memo, useState } from 'react';
import Icon from './Icon.jsx';

// Right inspector. Every value comes from the active chat session; where no
// backend exists (tokens, credits, security scores) it says so honestly.
function ContextPanel({ open, onClose, context, onAgentSelect }) {
  const [notice, setNotice] = useState('');
  const c = context || {};
  const status = c.streaming ? 'Thinking' : c.agent ? 'Ready' : 'No agent';

  const flash = (message) => { setNotice(message); setTimeout(() => setNotice(''), 1800); };

  const copyTranscript = async () => {
    const text = (c.transcript || []).join('\n\n');
    if (!text) { flash('No messages to copy yet.'); return; }
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
      else {
        const ta = document.createElement('textarea');
        ta.value = text; document.body.appendChild(ta); ta.select();
        document.execCommand('copy'); ta.remove();
      }
      flash('Conversation copied');
    } catch { flash('Could not copy conversation'); }
  };

  const copyLink = async () => {
    if (!c.conversation?.id) { flash('Open a conversation first.'); return; }
    const url = `${location.origin}${location.pathname}#/home?chat=${encodeURIComponent(c.conversation.id)}`;
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(url);
      else {
        const ta = document.createElement('textarea');
        ta.value = url; document.body.appendChild(ta); ta.select();
        document.execCommand('copy'); ta.remove();
      }
      flash('Link copied');
    } catch { flash('Could not copy link'); }
  };

  return (
    <aside className={`context-panel ${open ? 'open' : ''}`} aria-label="Context inspector" aria-hidden={!open} inert={!open}>
      <div className="context-head">
        <span className="section-label" style={{ padding: 0 }}>Inspector</span>
        <button className="mini-btn" type="button" onClick={onClose} aria-label="Close inspector" title="Close inspector">
          <Icon name="x" size={15} />
        </button>
      </div>

      <div className="context-scroll">
        <section className="context-block">
          <div className="context-label">Active agent</div>
          {c.agent ? (
            <div className="agent-card">
              <span className="spirit-avatar context-orb"><Icon name="bot" size={16} /></span>
              <span className="agent-meta">
                <strong>{c.agent.name}</strong>
                <small><span className={`status-dot ${c.streaming ? 'busy' : ''}`} /> {status}</small>
              </span>
            </div>
          ) : (
            <p className="context-empty">No active agent. Choose a specialist from the composer.</p>
          )}
          {c.agents?.length ? (
            <div className="agent-strip" aria-label="Switch agent">
              {c.agents.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  className={`agent-chip ${c.agent?.id === a.id ? 'active' : ''}`}
                  title={`Switch to ${a.name}`}
                  onClick={() => onAgentSelect?.(a.id)}
                >
                  {String(a.name || 'A').slice(0, 1).toUpperCase()}
                </button>
              ))}
            </div>
          ) : (
            <p className="context-empty">No saved agents yet.</p>
          )}
        </section>

        <section className="context-block">
          <div className="context-label">Context &amp; tools</div>
          {c.project ? (
            <div className="context-item"><Icon name="folder" size={14} /> Project: <strong>{c.project.name}</strong> · {c.project.files?.length || 0} files</div>
          ) : <div className="context-item muted">No project attached</div>}
          {c.skills?.length ? (
            c.skills.map((s) => <div className="context-item" key={s.slug} title={s.description}><Icon name="wand" size={14} /> {s.name}</div>)
          ) : <div className="context-item muted">No skills selected for this message</div>}
          <div className="context-item"><Icon name="paperclip" size={14} /> {c.attachmentCount || 0} attachments in session</div>
          <div className="context-item"><Icon name="message" size={14} /> {c.temporary ? 'Temporary chat' : 'Persistent chat'}</div>
          <p className="context-empty">Tool execution logs appear only when a real tool runs; none are simulated here.</p>
        </section>

        <section className="context-block">
          <div className="context-label">Session telemetry</div>
          <div className="telemetry-grid">
            <div><strong>{c.messageCount || 0}</strong><small>Messages</small></div>
            <div><strong>{c.attachmentCount || 0}</strong><small>Files</small></div>
          </div>
          <p className="context-empty">Token and credit meters need a billing/usage backend and are not shown in this build.</p>
        </section>

        <section className="context-block">
          <div className="context-label">Export</div>
          <div className="context-actions">
            <button className="btn btn-ghost btn-sm" type="button" onClick={copyTranscript}><Icon name="copy" size={14} /> Copy chat</button>
            <button className="btn btn-ghost btn-sm" type="button" onClick={copyLink}><Icon name="share" size={14} /> Copy link</button>
          </div>
          {notice ? <div className="composer-status" role="status" aria-live="polite">{notice}</div> : null}
        </section>
      </div>
    </aside>
  );
}

export default memo(ContextPanel);
