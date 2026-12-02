import { memo, useState } from 'react';
import Icon from './Icon.jsx';
import Markdown from './Markdown.jsx';

// A single chat message. User = plain; AI = safe markdown + actions.
function Message({ id, role, content, attachments, error, onCopy, onRegenerate, onSave, onEdit, onDelete, onDeleteAttachment, streaming }) {
  const isUser = role === 'user';
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [busyAction, setBusyAction] = useState('');
  async function runAction(action, fn, onSuccess) {
    if (busyAction) return;
    setBusyAction(action);
    try {
      await fn?.(id);
      onSuccess?.();
    } catch {
      // parent handlers surface user-facing errors
    } finally {
      setBusyAction('');
    }
  }
  return (
    <div className={`msg ${isUser ? 'user' : 'ai'}${error ? ' msg-error' : ''}`}>
      <span className={`msg-avatar ${isUser ? '' : 'spirit-avatar'}`}>{isUser ? 'You'[0] : <Icon name="sparkles" size={15} />}</span>
      <div className="msg-body">
        <div className="bubble" role={error ? 'status' : undefined} aria-live={error ? 'polite' : undefined}>
          {isUser ? content : <Markdown text={content} />}
          {streaming ? <span className="md-caret" aria-hidden="true">▍</span> : null}
        </div>
        {Array.isArray(attachments) && attachments.length ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
            {attachments.map((a, i) => {
              const isImage = String(a?.type || '').startsWith('image/');
              const src = a?.previewUrl || a?.dataUrl;
              return (
                <div key={a?.id || i} style={{ display: 'grid', gap: 4, maxWidth: '100%' }}>
                  {isImage && src ? (
                    <a href={src} target="_blank" rel="noreferrer" title="Open full image">
                      <img
                        src={src} alt={a?.name || 'generated image'} loading="lazy"
                        style={{ display: 'block', maxWidth: '100%', maxHeight: 360, borderRadius: 10, border: '1px solid var(--border)' }}
                      />
                    </a>
                  ) : null}
                  <span className="badge" title={a?.type || 'attachment'} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Icon name="paperclip" size={12} /> {a?.name || 'attachment'} {a?.size ? `(${Math.round(a.size/1024)}KB)` : ''}
                    {onDeleteAttachment ? <button type="button" className="mini-btn" aria-label={`Delete ${a?.name || 'attachment'}`} disabled={busyAction === `del-attachment-${a?.id || i}`} onClick={() => runAction(`del-attachment-${a?.id || i}`, () => onDeleteAttachment(a?.id))} style={{ padding: 0, minWidth: 16 }}>×</button> : null}
                  </span>
                </div>
              );
            })}
          </div>
        ) : null}
        {!streaming ? (
          <div className="msg-actions">
            {!isUser ? (
              <>
                <button type="button" className="mini-btn" title={copied ? 'Copied' : 'Copy'} aria-label={copied ? 'Copied' : 'Copy'} disabled={busyAction === 'copy'} style={{ color: copied ? 'var(--accent)' : undefined }} onClick={() => runAction('copy', onCopy, () => { setCopied(true); window.setTimeout(() => setCopied(false), 1500); })}><Icon name="copy" size={14} /></button>
                <button type="button" className="mini-btn" title={busyAction === 'regen' ? 'Regenerating' : 'Regenerate'} aria-label={busyAction === 'regen' ? 'Regenerating' : 'Regenerate'} aria-busy={busyAction === 'regen'} disabled={!!busyAction} onClick={() => runAction('regen', onRegenerate)}><Icon name="refresh" size={14} /></button>
                <button type="button" className="mini-btn" title={saved ? 'Saved' : 'Save'} aria-label={saved ? 'Saved' : 'Save'} disabled={busyAction === 'save'} style={{ color: saved ? 'var(--accent)' : undefined }} onClick={() => runAction('save', onSave, () => { setSaved(true); window.setTimeout(() => setSaved(false), 1500); })}><Icon name="bookmark" size={14} /></button>
              </>
            ) : (
              <button type="button" className="mini-btn" title="Edit" aria-label="Edit" disabled={!!busyAction} onClick={() => onEdit?.(id)}><Icon name="edit" size={14} /></button>
            )}
            <button type="button" className="mini-btn" title={busyAction === 'delete' ? 'Deleting' : 'Delete'} aria-label={busyAction === 'delete' ? 'Deleting' : 'Delete'} aria-busy={busyAction === 'delete'} disabled={!!busyAction} onClick={() => runAction('delete', onDelete)}><Icon name="trash" size={14} /></button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default memo(Message);
