import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import ChatInput from '../components/ChatInput.jsx';
import Message from '../components/Message.jsx';
import Particles from '../components/Particles.jsx';
import MagicReveal from '../components/MagicReveal.jsx';
import { GREETINGS } from '../data/mockData.js';
import {
  createConversation, updateConversation, addMessage, updateMessage,
  deleteMessage, listConversations, getConversation, renameConversation,
  pinConversation, archiveConversation,
} from '../services/chatService.js';
import { streamChat } from '../services/llm.js';
import { linkAttachmentToMessage, readAttachmentContent, deleteAttachment } from '../services/attachmentService.js';
import { saveMessage } from '../services/savedService.js';
import { getActiveMemoryContext } from '../services/memoryService.js';

// Main dashboard: conversation-first, ChatGPT-clean + luxury fantasy.
// PROJECT 2: real chat service + streaming + actions + persistence.
// NOTHING besides minimal chat lives here. AI streaming uses a provider;
// real model + keys come in Project 3 (local demo provider otherwise).
export default function Home({ model, onModelChange }) {
  const [conv, setConv] = useState(null); // current conversation
  const [messages, setMessages] = useState([]);
  const [streaming, setStreaming] = useState(false);
  const [temporary, setTemporary] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [titleDraft, setTitleDraft] = useState('');
  const endRef = useRef(null);
  const abortRef = useRef(null);
  const messagesRef = useRef(messages);
  const convRef = useRef(conv);
  const streamingRef = useRef(streaming);
  const [savedFlash, setSavedFlash] = useState(false);

  useEffect(() => { messagesRef.current = messages; }, [messages]);
  useEffect(() => { convRef.current = conv; }, [conv]);
  useEffect(() => { streamingRef.current = streaming; }, [streaming]);

  const empty = messages.length === 0;
  const greeting = GREETINGS[0];

  const previousMessageCountRef = useRef(messages.length);
  useEffect(() => {
    if (messages.length !== previousMessageCountRef.current || streaming) {
      endRef.current?.scrollIntoView({ behavior: streaming ? 'auto' : 'smooth', block: 'end' });
    }
    previousMessageCountRef.current = messages.length;
  }, [messages.length, streaming]);

  // Open a conversation selected from Search/History without duplicating chat state.
  useEffect(() => {
    let active = true;
    async function openFromHash() {
      const match = (location.hash || '').match(/#\/home\?(?:.*&)?chat=([^&]+)/);
      if (!match) {
        if (active) { setConv(null); setMessages([]); setTemporary(false); }
        return;
      }
      try {
        const c = await getConversation(decodeURIComponent(match[1]));
        if (active && c) { setConv(c); setMessages(c.messages || []); setTemporary(!!c.temporary); }
      } catch {}
    }
    void openFromHash();
    const onHashChange = () => { void openFromHash(); };
    window.addEventListener('hashchange', onHashChange);
    return () => {
      active = false;
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);

  const ensureConv = useCallback(async () => {
    if (conv) return conv;
    const c = await createConversation({ title: 'New Chat', temporary });
    if (!temporary) setConv(c);
    return c;
  }, [conv, temporary]);

  const runAssistant = useCallback(async (c, historyMsgs, { webSearch = false } = {}) => {
    const aiMsg = await addMessage(c.id, { role: 'ai', content: '' });
    const aiId = aiMsg?.messages?.[aiMsg.messages.length - 1]?.id;
    setMessages(aiMsg?.messages || []);
    setStreaming(true);
    const controller = new AbortController(); abortRef.current = controller;
    try {
      const history = historyMsgs || [];
      // Memory is user-managed, bounded, and injected as context into the first
      // user message. It is never stored in conversation history or elevated
      // to a browser-controlled system role.
      let memoryContext = '';
      // Temporary chats intentionally do not read saved Memory.
      if (!c?.temporary) {
        try { memoryContext = await getActiveMemoryContext(); }
        catch (error) { console.warn('Memory context unavailable:', error?.message || error); }
      }
      // Keep request payloads bounded: include only the newest three file contents.
      // All attachment metadata remains in the conversation; older file bytes are
      // fetched again only if the user attaches them to a new message.
      const allAttachments = history.flatMap((message) => (message.attachments || []).map((attachment) => attachment));
      const selectedAttachments = new Set(allAttachments.slice(-3).map((a) => a.id || a.storage_path || a.name));
      const omittedAttachments = Math.max(0, allAttachments.length - selectedAttachments.size);
      const attachmentContentByKey = new Map();
      await Promise.all([...selectedAttachments].map(async (attachmentKey) => {
        const attachment = allAttachments.find((a) => (a.id || a.storage_path || a.name) === attachmentKey);
        if (!attachment) return;
        attachmentContentByKey.set(attachmentKey, await readAttachmentContent(attachment).catch(() => null));
      }));
      const chatMessages = [];
      let memoryInjected = false;
      for (let messageIndex = 0; messageIndex < history.length; messageIndex += 1) {
        const m = history[messageIndex];
        const role = m.role === 'ai' ? 'assistant' : 'user';
        const parts = [];
        if (!memoryInjected && role === 'user' && memoryContext) {
          parts.push({ type: 'text', text: `[Memory context]\n${memoryContext}\n[End memory context]` });
          memoryInjected = true;
        }
        parts.push({ type: 'text', text: String(m.content || '') });
        for (const a of (m.attachments || [])) {
          const attachmentKey = a.id || a.storage_path || a.name;
          if (!selectedAttachments.has(attachmentKey)) continue;
          const fileContent = attachmentContentByKey.get(attachmentKey) ?? null;
          if (fileContent?.dataUrl && String(a?.type || '').startsWith('image/')) {
            parts.push({ type: 'image_url', image_url: { url: fileContent.dataUrl } });
          } else if (typeof fileContent?.text === 'string' && fileContent.text) {
            const excerpt = fileContent.text.slice(0, 15_000);
            parts.push({ type: 'text', text: `\n\n[Attached file: ${a.name || 'file'}]\n${excerpt}${fileContent.text.length > excerpt.length ? '\n[File text truncated for this request]' : ''}` });
          } else if (a.name) {
            parts.push({ type: 'text', text: `\n\n[Attached file: ${a.name}. Its content could not be extracted for this request.]` });
          }
        }
        if (messageIndex === history.length - 1 && omittedAttachments > 0) {
          parts.push({ type: 'text', text: `\n\n[Note: ${omittedAttachments} older attachment(s) were omitted to keep this request within size limits.]` });
        }
        const messageContent = parts.length === 1 ? parts[0].text : parts;
        chatMessages.push({ role, content: messageContent });
      }
      await streamChat({
        messages: chatMessages, model, webSearch, signal: controller.signal,
        onToken: (_chunk, full) => {
          setMessages((cur) => cur.map((m) => (m.id === aiId ? { ...m, content: full } : m)));
        },
      }).then(async (full) => {
        if (aiId) await updateMessage(c.id, aiId, { content: full });
      });
    } catch (e) {
      void updateMessage(c.id, aiId, { content: `[Error] ${e?.message || e}`, error: true });
      setMessages((cur) => cur.map((m) => (m.id === aiId ? { ...m, content: `[Error] ${e?.message || e}`, error: true } : m)));
    } finally { setStreaming(false); abortRef.current = null; }
  }, [model]);

  const send = useCallback(async (text, opts = {}) => {
    if (streamingRef.current) return;
    try {
      const c = await ensureConv();
      const persistedAttachments = (opts.attachments || []).map(({ dataUrl, text, ...meta }) => meta); // metadata only; no base64/private content in DB
      const userMsg = { role: 'user', content: text, webSearch: !!opts.webSearch, imageGen: !!opts.imageGen, attachments: persistedAttachments };
      const updated = await addMessage(c.id, userMsg);
      const hist = updated?.messages || [...messagesRef.current, userMsg];
      setMessages(hist);
      // link uploaded attachments to the EXACT saved user message id; honest on failure (message+file preserved)
      const msgId = updated?.lastAddedMessage?.id || hist[hist.length - 1]?.id || null;
      for (const a of (opts.attachments || [])) {
        try { if (a?.id && msgId) await linkAttachmentToMessage(a.id, msgId); }
        catch (e) { setMessages((cur) => [...cur, { id: `attach-err-${Date.now()}`, role: 'ai', content: `[Attachment link failed] ${e?.message || 'unknown'}. Message and uploaded file preserved.`, error: true }]); }
      }
      await runAssistant(c, hist, { webSearch: !!opts.webSearch });
    } catch (e) {
      setMessages((cur) => [...cur, { id: `error-${Date.now()}`, role: 'ai', content: `[Backend error] ${e?.message || 'Unable to save this message.'}`, error: true }]);
    }
  }, [conv, temporary, messages, ensureConv, runAssistant]);

  const stop = useCallback(() => { abortRef.current?.abort(); setStreaming(false); }, []);

  const onCopy = useCallback((id) => { const m = messagesRef.current.find((x) => x.id === id); if (m) navigator.clipboard?.writeText(m.content); }, []);

  const onRegenerate = useCallback(async (id) => {
    if (!convRef.current || streamingRef.current) return;
    // find last user message before this AI message
    const idx = messagesRef.current.findIndex((m) => m.id === id);
    const before = messagesRef.current.slice(0, idx).filter((m) => m.role === 'user');
    const lastUser = before[before.length - 1];
    if (!lastUser) return;
    // drop this AI message + regenerate from history up to it
    await deleteMessage(convRef.current.id, id);
    const trimmed = messagesRef.current.slice(0, idx);
    setMessages(trimmed);
    await runAssistant(convRef.current, trimmed);
  }, [deleteMessage, runAssistant]);

  const onSave = useCallback(async (id) => {
    const m = messagesRef.current.find((x) => x.id === id); const c = convRef.current; if (!m || !c) return;
    try {
      await saveMessage({ conversationId: c.id, messageId: id, content: m.content, title: c.title });
      setSavedFlash(true); setTimeout(() => setSavedFlash(false), 1200);
    } catch (e) {
      setMessages((cur) => [...cur, { id: 'save-error-' + Date.now(), role: 'ai', content: '[Save error] ' + (e?.message || 'Unable to save message.'), error: true }]);
    }
  }, [saveMessage]);

  const onDelete = useCallback(async (id) => { const c = convRef.current; if (!c) return; const u = await deleteMessage(c.id, id); setMessages(u?.messages || messagesRef.current.filter((m) => m.id !== id)); }, [deleteMessage]);

  const onDeleteAttachment = useCallback(async (attachmentId) => {
    if (!attachmentId) return;
    try {
      await deleteAttachment(attachmentId);
      setMessages((cur) => cur.map((m) => ({ ...m, attachments: (m.attachments || []).filter((a) => a?.id !== attachmentId) })));
    } catch (e) {
      setMessages((cur) => [...cur, { id: `attach-delete-err-${Date.now()}`, role: 'ai', content: `[Attachment delete failed] ${e?.message || 'unknown'}`, error: true }]);
    }
  }, [deleteAttachment]);

  const onEdit = useCallback((id) => { setEditingId(id); }, []);

  const submitEdit = useCallback(async (id, newText) => {
    const c = convRef.current; if (!c) return;
    const idx = messagesRef.current.findIndex((m) => m.id === id);
    const trimmed = messagesRef.current.slice(0, idx); // drop edited + everything after
    // persist: rebuild conversation messages
    await updateConversation(c.id, { messages: trimmed });
    const withEdit = await addMessage(c.id, { role: 'user', content: newText });
    setMessages(withEdit?.messages || [...trimmed, { id, role: 'user', content: newText }]);
    setEditingId(null);
    await runAssistant(c, withEdit?.messages || [...trimmed, { role: 'user', content: newText }]);
  }, [updateConversation, addMessage, runAssistant]);

  const toggleTemporary = useCallback(() => { setTemporary((t) => !t); }, []);

  return (
    <div className="chat">
      <Particles count={12} />
      <div className="chat-scroll">
        {empty ? (
          <MagicReveal className="greeting-wrap" style={{ margin: 'auto' }}>
            <div className="greeting">
              <span className="greeting-mark magic-glow crystal-float"><Icon name="sparkles" size={28} /></span>
              <h1 className="glow-text">{greeting}</h1>
              <p>AETHER AI · your magical thinking companion. Start a conversation below.</p>
              <button className="chip" style={{ marginTop: 12 }} onClick={toggleTemporary} aria-pressed={temporary}>
                <Icon name={temporary ? 'check' : 'message'} size={14} /> {temporary ? 'Temporary chat ON' : 'Temporary chat'}
              </button>
            </div>
          </MagicReveal>
        ) : (
          <div className="chat-inner">
            {/* conversation title controls */}
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', marginBottom: 4 }}>
              {editingId === '__title__' ? (
                <input className="input" style={{ maxWidth: 320, textAlign: 'center' }} value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)} autoFocus
                  onBlur={() => { if (conv) void renameConversation(conv.id, titleDraft || 'New Chat'); setEditingId(null); }}
                  onKeyDown={(e) => { if (e.key === 'Enter') { if (conv) void renameConversation(conv.id, titleDraft || 'New Chat'); setEditingId(null); } }} />
              ) : (
                <button className="chip" onClick={() => { setTitleDraft(conv?.title || 'New Chat'); setEditingId('__title__'); }} title="Rename conversation">
                  {conv?.title || 'New Chat'} <Icon name="edit" size={12} />
                </button>
              )}
              {conv ? (
                <>
                  <button className="mini-btn" title="Pin" onClick={() => void pinConversation(conv.id, !conv.pinned)} aria-pressed={conv.pinned}><Icon name="pin" size={14} /></button>
                  <button className="mini-btn" title="Archive" onClick={() => void archiveConversation(conv.id, true)}><Icon name="library" size={14} /></button>
                </>
              ) : null}
              {temporary ? <span className="badge">temporary</span> : null}
            </div>

            {messages.map((m) => (
              editingId === m.id && m.role === 'user' ? (
                <EditBox key={m.id} initial={m.content} onSubmit={(t) => submitEdit(m.id, t)} onCancel={() => setEditingId(null)} />
              ) : (
                <Message key={m.id} id={m.id} role={m.role} content={m.content} attachments={m.attachments}
                  onCopy={onCopy} onRegenerate={onRegenerate} onSave={onSave} onEdit={onEdit} onDelete={onDelete} onDeleteAttachment={onDeleteAttachment} />
              )
            ))}
            {streaming && (messages[messages.length - 1]?.role !== 'ai' || !messages[messages.length - 1]?.content) ? (
              <div className="msg ai"><span className="msg-avatar"><Icon name="sparkles" size={15} /></span>
                <div className="bubble typing glass"><span /><span /><span /></div></div>
            ) : null}
            {savedFlash ? <div className="note-pill" style={{ margin: '0 auto' }}><Icon name="check" size={12} /> Saved</div> : null}
            <div ref={endRef} />
          </div>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', gap: 8, padding: '0 16px' }}>
        {streaming ? <button className="btn btn-outline btn-sm" onClick={stop}><Icon name="x" size={13} /> Stop generation</button> : null}
      </div>
      <ChatInput onSend={send} model={model} onModelChange={onModelChange} disabled={streaming} conversationId={conv?.id || null} />
    </div>
  );
}

function EditBox({ initial, onSubmit, onCancel }) {
  const [t, setT] = useState(initial);
  return (
    <div className="msg user"><span className="msg-avatar">You</span>
      <div className="msg-body" style={{ maxWidth: '78%', textAlign: 'left' }}>
        <textarea className="textarea" value={t} onChange={(e) => setT(e.target.value)} autoFocus />
        <div style={{ display: 'flex', gap: 6, marginTop: 6, justifyContent: 'flex-end' }}>
          <button className="btn btn-ghost btn-sm" onClick={() => onSubmit(t)}>Save & submit</button>
          <button className="btn btn-outline btn-sm" onClick={onCancel}>Cancel</button>
        </div>
      </div></div>
  );
}
