import { useRef, useState } from 'react';
import Icon from './Icon.jsx';
import Dropdown, { DropdownItem } from './Dropdown.jsx';
import { MODELS } from '../data/navigation.js';

// Premium floating chat input. Visual controls only — no backend.
export default function ChatInput({ onSend, model, onModelChange, disabled }) {
  const [text, setText] = useState('');
  const [webSearch, setWebSearch] = useState(false);
  const [imageGen, setImageGen] = useState(false);
  const taRef = useRef(null);

  function submit() {
    const value = text.trim();
    if (!value || disabled) return;
    onSend?.(value, { webSearch, imageGen });
    setText('');
    if (taRef.current) taRef.current.style.height = 'auto';
  }

  function onKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); }
  }

  function autosize(e) {
    setText(e.target.value);
    const el = e.target; el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 160) + 'px';
  }

  return (
    <div className="composer-wrap">
      <div className="composer magic-border">
        <textarea
          ref={taRef} className="composer-input" rows={1}
          placeholder="Ask Aether anything…"
          value={text} onChange={autosize} onKeyDown={onKeyDown}
          aria-label="Message" disabled={disabled}
        />
        <div className="composer-bar">
          {/* Attachment */}
          <button className="icon-btn tooltip" data-tip="Attach file" aria-label="Attachment" type="button">
            <Icon name="paperclip" size={18} />
          </button>
          {/* Image generation */}
          <button
            className={`chip tooltip ${imageGen ? 'on' : ''}`} data-tip="Image generation" type="button"
            onClick={() => setImageGen((v) => !v)} aria-pressed={imageGen}
          >
            <Icon name="image" size={16} /> <span className="hide-mobile">Image</span>
          </button>
          {/* Web search */}
          <button
            className={`chip tooltip ${webSearch ? 'on' : ''}`} data-tip="Web search" type="button"
            onClick={() => setWebSearch((v) => !v)} aria-pressed={webSearch}
          >
            <Icon name="globe" size={16} /> <span className="hide-mobile">Search</span>
          </button>

          <span className="spacer" />

          {/* Model selector */}
          <Dropdown
            triggerClass="dropdown-trigger model-select" label="Model selector" align="right"
            trigger={<><Icon name="sparkles" size={13} /> <span className="hide-mobile">{model}</span> <Icon name="chevron-down" size={12} /></>}
          >
            {MODELS.map((m) => <DropdownItem key={m} active={m === model} onClick={() => onModelChange?.(m)}>{m}</DropdownItem>)}
          </Dropdown>

          {/* Voice input + Send: separate, never overlap; send on far right */}
          <span className="composer-actions">
            <button className="icon-btn tooltip composer-mic" data-tip="Voice input" aria-label="Voice input" type="button">
              <Icon name="mic" size={18} />
            </button>
            <button className="orb tooltip composer-send" data-tip="Send" aria-label="Send" type="button" onClick={submit} disabled={disabled || !text.trim()}>
              <Icon name="send" size={17} />
            </button>
          </span>
        </div>
      </div>
      <div className="composer-hint">Aether can make mistakes. Verify important information. · Secure AI backend when configured.</div>
    </div>
  );
}
