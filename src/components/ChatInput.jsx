import { forwardRef, memo, useImperativeHandle, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import Dropdown, { DropdownItem } from './Dropdown.jsx';
import { MODELS } from '../data/navigation.js';
import { uploadAttachment, readImageForAI, extractText, rememberAttachmentContent } from '../services/attachmentService.js';

// Premium floating chat input, backed by real upload/search/image/voice actions.
function ChatInputImpl({ onSend, model, onModelChange, disabled, thinking = false, conversationId, onCancelUpload, agents = [], agent = null, onAgentChange }, ref) {
  const [text, setText] = useState('');
  const [webSearch, setWebSearch] = useState(false);
  const [imageMode, setImageMode] = useState(false);
  const [workflow, setWorkflow] = useState(null);
  const [attachments, setAttachments] = useState([]);
  const [attachMsg, setAttachMsg] = useState('');
  const [uploadPct, setUploadPct] = useState(null);
  const [agentOpenSignal, setAgentOpenSignal] = useState(0);
  const abortRef = useRef(null);
  const voiceRef = useRef(null);
  const fileRef = useRef(null);
  const taRef = useRef(null);

  // Imperative surface lets visible capability cards trigger the same real
  // composer controls instead of relying on brittle DOM selector queries.
  useImperativeHandle(ref, () => ({
    focusComposer: () => taRef.current?.focus(),
    setImageModeEnabled: (on = true) => {
      setImageMode(Boolean(on));
      setAttachMsg(on ? 'Image mode: your next message will generate an image.' : '');
    },
    setWebSearchEnabled: (on = true) => setWebSearch(Boolean(on)),
    openAttachments: () => fileRef.current?.click(),
    startVoice: () => startVoice(),
    openAgentSelector: () => setAgentOpenSignal((n) => n + 1),
    // Quick-prompt cards prefill the real composer and set exactly the
    // requested real mode. Nothing is auto-sent; the user can edit, then send.
    setDraft: (draft = '', options = {}) => {
      setText(draft);
      // Never inherit stale modes from a previous quick spell / toggle.
      setImageMode(typeof options.imageMode === 'boolean' ? options.imageMode : false);
      setWebSearch(typeof options.webSearch === 'boolean' ? options.webSearch : false);
      setWorkflow(typeof options.workflow === 'string' ? options.workflow : null);
      setAttachMsg(options.imageMode ? 'Image mode: your next message will generate an image.' : '');
      requestAnimationFrame(() => {
        taRef.current?.focus();
        if (taRef.current) taRef.current.style.height = 'auto';
        if (taRef.current) taRef.current.style.height = `${Math.min(taRef.current.scrollHeight, 160)}px`;
      });
    },
    clearModes: () => { setImageMode(false); setWebSearch(false); setWorkflow(null); setAttachMsg(''); },
  }), []);

  async function onPickFile(e) {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    setAttachMsg('Uploading…');
    try {
      const controller = new AbortController(); abortRef.current = controller; setUploadPct(0);
      const meta = await uploadAttachment(file, {
        conversationId: conversationId || null, // real id or null; NOT 'pending'
        signal: controller.signal, onProgress: (pct) => setUploadPct(pct),
      });
      // capture content locally for secure AI request (not faked; model/provider may not support)
      let dataUrl = null; let text = null;
      try { if (String(file.type || '').startsWith('image/')) dataUrl = await readImageForAI(file); } catch { dataUrl = null; }
      try { text = await extractText(file); } catch { text = null; }
      const rich = { ...meta, dataUrl, text };
      rememberAttachmentContent(meta, { dataUrl, text });
      setAttachments((a) => [...a, rich]); setAttachMsg(dataUrl || text ? 'Attached ' + meta.name : 'Uploaded ' + meta.name + ' (AI preview unavailable for this file type)');
    } catch (err) { setAttachMsg('Attach failed: ' + (err?.message || 'unknown')); } // NOT fake success
    finally { abortRef.current = null; setUploadPct(null); }
  }

  function submit() {
    const value = text.trim();
    if ((!value && attachments.length === 0) || disabled) return;
    onSend?.(value || '(attachment)', { webSearch, imageGen: imageMode, attachments, workflow });
    setText(''); setAttachments([]); setAttachMsg(''); setImageMode(false); setWorkflow(null);
    if (taRef.current) taRef.current.style.height = 'auto';
  }

  function startVoice() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { setAttachMsg('Voice input is not supported in this browser.'); return; }
    if (voiceRef.current) return;
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results || []).map((result) => result[0]?.transcript || '').join(' ').trim();
      if (transcript) setText((value) => (value ? `${value} ${transcript}` : transcript));
    };
    recognition.onerror = () => setAttachMsg('Voice input failed.');
    recognition.onend = () => { voiceRef.current = null; };
    voiceRef.current = recognition;
    try { recognition.start(); setAttachMsg('Listening…'); }
    catch { voiceRef.current = null; setAttachMsg('Voice input failed.'); }
  }

  function onKeyDown(e) {
    let enterToSend = true;
    try { enterToSend = JSON.parse(localStorage.getItem('aether.settings') || '{}').enterToSend !== false; } catch { enterToSend = true; }
    if (enterToSend && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); }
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
          placeholder={imageMode ? 'Describe the image you want to generate…' : 'Ask Aether anything…'}
          value={text} onChange={autosize} onKeyDown={onKeyDown}
          aria-label="Message" disabled={disabled}
        />
        <div className="composer-bar">
          {/* Attachment — real authenticated upload; honest failure, not fake */}
          <button className="icon-btn tooltip" data-tip="Attach file" aria-label="Attach file" type="button" onClick={() => fileRef.current?.click()}>
            <Icon name="paperclip" size={18} />
          </button>
          <input ref={fileRef} type="file" hidden onChange={onPickFile} />
          {uploadPct !== null ? <button className="mini-btn" title="Cancel upload" aria-label="Cancel upload" onClick={() => { abortRef.current?.abort(); onCancelUpload?.(); }}>{uploadPct}% ✕</button> : null}
          {/* Image generation */}
          <button
            className={`chip tooltip ${imageMode ? 'on' : ''}`} data-tip="Generate an image from your prompt (5 per day)" type="button"
            onClick={() => { setImageMode((v) => !v); setAttachMsg(imageMode ? '' : 'Image mode: your next message will generate an image.'); }}
            aria-pressed={imageMode} aria-label="Image generation"
          >
            <Icon name="image" size={16} /> <span className="hide-mobile">Image</span>
          </button>
          {/* Web search */}
          <button
            className={`chip tooltip ${webSearch ? 'on' : ''}`} data-tip="Web search (OpenRouter may charge additional search usage)" type="button"
            onClick={() => setWebSearch((v) => !v)} aria-pressed={webSearch} aria-label="Web search"
          >
            <Icon name="globe" size={16} /> <span className="hide-mobile">Search</span>
          </button>

          <span className="spacer" />

          {/* Agent selector */}
          {agents.length ? (
            <Dropdown
              triggerClass="dropdown-trigger model-select agent-select" label="Agent selector" align="right" openSignal={agentOpenSignal}
              trigger={<><Icon name="bot" size={13} /> <span className="hide-mobile">{agent?.name || 'Agent'}</span> <Icon name="chevron-down" size={12} /></>}
            >
              <DropdownItem active={!agent} onClick={() => onAgentChange?.(null)}>Default</DropdownItem>
              {agents.map((item) => <DropdownItem key={item.id} active={item.id === agent?.id} onClick={() => onAgentChange?.(item)}>{item.name}</DropdownItem>)}
            </Dropdown>
          ) : null}

          {/* Model selector */}
          <Dropdown
            triggerClass="dropdown-trigger model-select" label="Model selector" align="right"
            trigger={<><Icon name="sparkles" size={13} /> <span className="hide-mobile">{model}</span> <Icon name="chevron-down" size={12} /></>}
          >
            {MODELS.map((m) => <DropdownItem key={m} active={m === model} onClick={() => onModelChange?.(m)}>{m}</DropdownItem>)}
          </Dropdown>

          {/* Voice input + Send: separate, never overlap; send on far right */}
          <span className="composer-actions">
            <button className="icon-btn tooltip composer-mic" data-tip="Voice input" aria-label="Voice input" type="button" onClick={startVoice}>
              <Icon name="mic" size={18} />
            </button>
            <button className={`orb tooltip composer-send ${thinking ? 'thinking' : ''}`} data-tip="Send" aria-label="Send" type="button" onClick={submit} disabled={disabled || (!text.trim() && attachments.length === 0)}>
              <span className="orb-core" aria-hidden="true" />
              <span className="orb-runes" aria-hidden="true" />
              <Icon name="send" size={17} />
            </button>
          </span>
        </div>
      </div>
      {attachMsg ? <div className="composer-status" role="status" aria-live="polite">{attachMsg}{uploadPct !== null ? ` (${uploadPct}%)` : ''}</div> : null}
      <div className="composer-hint">Responses stream from your configured AI provider. Verify important information.</div>
    </div>
  );
}

const ChatInput = memo(forwardRef(ChatInputImpl));
ChatInput.displayName = 'ChatInput';
export default ChatInput;