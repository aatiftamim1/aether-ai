import Icon from './Icon.jsx';
import Markdown from './Markdown.jsx';

// A single chat message. User = plain; AI = safe markdown + actions.
export default function Message({ id, role, content, onCopy, onRegenerate, onSave, onEdit, onDelete, streaming }) {
  const isUser = role === 'user';
  return (
    <div className={`msg ${isUser ? 'user' : 'ai'}`}>
      <span className="msg-avatar">{isUser ? 'You'[0] : <Icon name="sparkles" size={15} />}</span>
      <div className="msg-body">
        <div className="bubble">
          {isUser ? content : <Markdown text={content} />}
          {streaming ? <span className="md-caret" aria-hidden="true">▍</span> : null}
        </div>
        {!streaming ? (
          <div className="msg-actions">
            {!isUser ? (
              <>
                <button className="mini-btn" title="Copy" aria-label="Copy" onClick={() => onCopy?.(id)}><Icon name="copy" size={14} /></button>
                <button className="mini-btn" title="Regenerate" aria-label="Regenerate" onClick={() => onRegenerate?.(id)}><Icon name="refresh" size={14} /></button>
                <button className="mini-btn" title="Save" aria-label="Save" onClick={() => onSave?.(id)}><Icon name="bookmark" size={14} /></button>
              </>
            ) : (
              <button className="mini-btn" title="Edit" aria-label="Edit" onClick={() => onEdit?.(id)}><Icon name="edit" size={14} /></button>
            )}
            <button className="mini-btn" title="Delete" aria-label="Delete" onClick={() => onDelete?.(id)}><Icon name="trash" size={14} /></button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
