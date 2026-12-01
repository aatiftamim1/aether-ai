import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import ChatInput from '../components/ChatInput.jsx';
import Message from '../components/Message.jsx';
import Particles from '../components/Particles.jsx';
import MagicReveal from '../components/MagicReveal.jsx';
import { GREETINGS } from '../data/mockData.js';
import {
  createConversation, updateConversation, addMessage, updateMessage,
  deleteMessage, deleteConversation, getConversation, renameConversation,
  pinConversation, archiveConversation, deriveConversationTitle, notifyConversationsChanged,
} from '../services/chatService.js';
import { runAgent } from '../services/agentRuntime.js';
import { linkAttachmentToMessage, readAttachmentContent, deleteAttachment, uploadAttachment, createSignedDownloadUrl } from '../services/attachmentService.js';
import { generateImage } from '../services/imageService.js';
import { getDefaultAgent, listAgents } from '../services/agentService.js';
import { getProject } from '../services/projectService.js';
import { saveMessage } from '../services/savedService.js';
import { getActiveMemoryContext } from '../services/memoryService.js';
import { selectSkills, formatSkillContextMessage } from '../services/skillService.js';

// Main dashboard: conversation-first, ChatGPT-clean + luxury fantasy.
// PROJECT 2: real chat service + streaming + actions + persistence.
// NOTHING besides minimal chat lives here. AI streaming uses a provider;
// real model + keys come in Project 3 (local demo provider otherwise).
export default function Home({ model, onModelChange, initialPrompt = '', onPromptConsumed }) {
  const [conv, setConv] = useState(null); // current conversation
  const [messages, setMessages] = useState([]);
  const [streaming, setStreaming] = useState(false);
  const [temporary, setTemporary] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [titleDraft, setTitleDraft] = useState('');
  const endRef = useRef(null);
  const composerRef = useRef(null);
  const abortRef = useRef(null);
  const messagesRef = useRef(messages);
  const convRef = useRef(conv);
  const streamingRef = useRef(streaming);
  const agentsRef = useRef([]);
  const [savedFlash, setSavedFlash] = useState(false);
  const [recentError, setRecentError] = useState('');
  const [opening, setOpening] = useState(false);
  const [agent, setAgent] = useState(null);
  const [agents, setAgents] = useState([]);
  const [project, setProject] = useState(null);
  const [activeSkills, setActiveSkills] = useState([]);

  useEffect(() => {
    if (!initialPrompt) return undefined;
    const timer = window.setTimeout(() => {
      composerRef.current?.setDraft(initialPrompt);
      composerRef.current?.focusComposer();
      onPromptConsumed?.();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialPrompt]);

  useEffect(() => {
    let active = true;
    getDefaultAgent()
      .then((row) => { if (active) setAgent(row); })
      .catch(() => { /* no default agent is a valid state */ });
    listAgents()
      .then((rows) => { if (active) setAgents(rows); })
      .catch(() => { /* agent list unavailable */ });
    return () => { active = false; };
  }, []);

  const pushError = useCallback((text) => {
    setMessages((cur) => [...cur, { id: `ui-error-${Date.now()}`, role: 'ai', content: text, error: true }]);
  }, []);

  useEffect(() => { messagesRef.current = messages; }, [messages]);
  useEffect(() => { convRef.current = conv; }, [conv]);
  useEffect(() => { streamingRef.current = streaming; }, [streaming]);
  useEffect(() => { agentsRef.current = agents; }, [agents]);

  const withPreviews = useCallback(async (list) => Promise.all((list || []).map(async (message) => {
    const attachments = message.attachments || [];
    if (!attachments.length) return message;
    const next = await Promise.all(attachments.map(async (attachment) => {
      if (!String(attachment?.type || '').startsWith('image/') || !attachment.storage_path) return attachment;
      try { return { ...attachment, previewUrl: await createSignedDownloadUrl(attachment.storage_path) }; }
      catch { return attachment; }
    }));
    return { ...message, attachments: next };
  })), []);

  const runImageGeneration = useCallback(async (c, prompt) => {
    if (!c) return;
    setStreaming(true);
    try {
      const result = await generateImage({ prompt, aspectRatio: '1:1' });
      const blob = await (await fetch(result.imageDataUrl)).blob();
      const extension = blob.type === 'image/jpeg' ? 'jpg' : (blob.type.split('/')[1] || 'png');
      const file = new File([blob], `aether-image-${Date.now()}.${extension}`, { type: blob.type || 'image/png' });
      const meta = await uploadAttachment(file, { conversationId: c.id });
      const saved = await addMessage(c.id, { role: 'ai', content: '', attachments: [meta] });
      const messageId = saved?.lastAddedMessage?.id;
      if (messageId) await linkAttachmentToMessage(meta.id, messageId);
      let previewUrl = null;
      try { previewUrl = await createSignedDownloadUrl(meta.storage_path); } catch { previewUrl = null; }
      const withPreview = { ...meta, previewUrl };
      const rows = saved?.messages || messagesRef.current;
      setMessages(rows.map((message) => (message.id === messageId ? { ...message, attachments: [withPreview] } : message)));
      notifyConversationsChanged();
    } catch (error) {
      pushError(`[Image generation] ${error?.message || 'Image generation failed.'}`);
    } finally {
      setStreaming(false);
    }
  }, [pushError]);

  const empty = messages.length === 0;
  const greeting = GREETINGS[0];

  const previousMessageCountRef = useRef(messages.length);
  useEffect(() => {
    if (messages.length !== previousMessageCountRef.current || streaming) {
      endRef.current?.scrollIntoView({ behavior: streaming ? 'auto' : 'smooth', block: 'end' });
    }
    previousMessageCountRef.current = messages.length;
  }, [messages.length, streaming]);

  // Publish real session context for the desktop inspector panel.
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('aether:context', {
      detail: {
        agent: agent ? { id: agent.id, name: agent.name, avatar: agent.avatar, tools: agent.tools || [] } : null,
        agents: agents.map((a) => ({ id: a.id, name: a.name, avatar: a.avatar })),
        project: project ? { id: project.id, name: project.name, files: project.files || [] } : null,
        skills: activeSkills.map((s) => ({ slug: s.slug, name: s.name, description: s.description })),
        conversation: conv ? { id: conv.id, title: conv.title, temporary: !!conv.temporary } : null,
        messageCount: messages.length,
        attachmentCount: messages.reduce((sum, m) => sum + (m.attachments?.length || 0), 0),
        transcript: messages.slice(-20).map((m) => `${m.role === 'user' ? 'You' : 'Aether'}: ${String(m.content || '').slice(0, 1200)}`),
        streaming,
        temporary,
      },
    }));
  }, [agent, agents, project, activeSkills, conv, messages.length, streaming, temporary]);

  // Agent switcher in the inspector changes the same real composer agent.
  useEffect(() => {
    const onSelect = (event) => {
      const id = event?.detail?.agentId;
      const found = agentsRef.current.find((a) => a.id === id || (!id && a.isDefault));
      setAgent(found || null);
    };
    window.addEventListener('aether:agent-select', onSelect);
    return () => window.removeEventListener('aether:agent-select', onSelect);
  }, []);

  // Open a conversation selected from Search/History without duplicating chat state.
  useEffect(() => {
    let active = true;
    async function openFromHash() {
      const match = (location.hash || '').match(/#\/(?:home|chat)\?(?:.*&)?chat=([^&]+)/);
      if (!match) {
        if (active) { setConv(null); setMessages([]); setTemporary(false); setOpening(false); setProject(null); setRecentError(''); }
        return;
      }
      setOpening(true);
      try {
        const c = await getConversation(decodeURIComponent(match[1]));
        if (!active) return;
        if (c) {
          setConv(c);
          setMessages(await withPreviews(c.messages || []));
          setTemporary(!!c.temporary);
          setRecentError('');
          setProject(c.projectId ? await getProject(c.projectId).catch(() => null) : null);
        } else {
          setConv(null);
          setMessages([]);
          setProject(null);
          setRecentError('That conversation could not be found.');
        }
      } catch (error) {
        if (active) setRecentError(error?.message || 'Unable to open that conversation.');
      } finally {
        if (active) setOpening(false);
      }
    }
    void openFromHash();
    const onHashChange = () => { void openFromHash(); };
    window.addEventListener('hashchange', onHashChange);
    return () => {
      active = false;
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);

  const ensureConv = useCallback(async (title = 'New Chat') => {
    if (conv) return conv;
    const c = await createConversation({ title, temporary, agentId: agent?.id || null, projectId: project?.id || null });
    if (!temporary) setConv(c);
    return c;
  }, [conv, temporary, agent, project]);

  const runAssistant = useCallback(async (c, historyMsgs, { webSearch = false, workflow = null } = {}) => {
    const aiMsg = await addMessage(c.id, { role: 'ai', content: '' });
    const aiId = aiMsg?.messages?.[aiMsg.messages.length - 1]?.id;
    setMessages(aiMsg?.messages || []);
    setStreaming(true);
    notifyConversationsChanged();
    const controller = new AbortController(); abortRef.current = controller;
    try {
      const history = historyMsgs || [];
      // Agent + project context is prepended once, as user context (never a
      // system role). Memory is user-managed, bounded, and injected separately.
      const contextLines = [];
      if (agent) {
        contextLines.push(`[Active agent: ${agent.name}]`);
        if (agent.personality) contextLines.push(`Personality: ${agent.personality}`);
        if (agent.instructions) contextLines.push(`Instructions: ${agent.instructions}`);
        if (Array.isArray(agent.tools) && agent.tools.length) contextLines.push(`Tools: ${agent.tools.join(', ')}`);
      }
      if (project) {
        contextLines.push(`[Active project: ${project.name}]`);
        if (project.instructions) contextLines.push(`Project instructions: ${project.instructions}`);
        if (project.notes) contextLines.push(`Project notes: ${String(project.notes).slice(0, 1000)}`);
      }
      const contextText = contextLines.join('\n');
      // Skill context: select relevant skills based on the latest user message.
      const lastUserMessage = [...history].reverse().find((m) => m.role === 'user');
      const selectedSkills = selectSkills(lastUserMessage?.content || '', { limit: 3 });
      const skillContext = formatSkillContextMessage(selectedSkills);
      setActiveSkills(selectedSkills);
      let memoryContext = '';
      // Temporary chats intentionally do not read saved Memory.
      if (!c?.temporary && agent?.memoryEnabled !== false) {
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
      let contextInjected = false;
      let skillInjected = false;
      for (let messageIndex = 0; messageIndex < history.length; messageIndex += 1) {
        const m = history[messageIndex];
        const role = m.role === 'ai' ? 'assistant' : 'user';
        const parts = [];
        if (!contextInjected && role === 'user' && contextText) {
          parts.push({ type: 'text', text: `[Context]\n${contextText}\n[End context]` });
          contextInjected = true;
        }
        if (!skillInjected && role === 'user' && skillContext) {
          parts.push({ type: 'text', text: skillContext });
          skillInjected = true;
        }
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
        // Never send empty content (backend rejects it) — drop blank turns.
        const hasContent = typeof messageContent === 'string'
          ? messageContent.trim().length > 0
          : Array.isArray(messageContent) && messageContent.some((p) => (p?.type === 'text' ? String(p.text || '').trim().length > 0 : true));
        if (!hasContent) continue;
        chatMessages.push({ role, content: messageContent });
      }
      let temperature;
      try { const s = JSON.parse(localStorage.getItem('aether.settings') || '{}'); if (typeof s.temperature === 'number') temperature = s.temperature; } catch { /* ignore */ }
      // Real agent mode: provider tool-calling + multi-step real tool execution.
      const finalUser = chatMessages[chatMessages.length - 1];
      const goal = typeof finalUser?.content === 'string' ? finalUser.content : (finalUser?.content || []).filter((x) => x?.type === 'text').map((x) => x.text).join('\n');
      const historyForAgent = chatMessages.slice(0, -1);
      await runAgent({
        goal, history: historyForAgent, model, agent, temperature, signal: controller.signal, attachments: allAttachments, webSearch, workflow,
        onEvent: () => { /* real tool events handled inside agent runtime; no fake success */ },
      }).then(async (result) => {
        const full = result?.content || '';
        setMessages((cur) => cur.map((m) => (m.id === aiId ? { ...m, content: full } : m)));
        if (aiId) await updateMessage(c.id, aiId, { content: full });
      });
    } catch (e) {
      void updateMessage(c.id, aiId, { content: `[Error] ${e?.message || e}`, error: true });
      setMessages((cur) => cur.map((m) => (m.id === aiId ? { ...m, content: `[Error] ${e?.message || e}`, error: true } : m)));
    } finally { setStreaming(false); abortRef.current = null; }
  }, [model, agent, project]);

  const send = useCallback(async (text, opts = {}) => {
    if (streamingRef.current) return;
    try {
      const needsTitle = !convRef.current || convRef.current.title === 'New Chat';
      const title = needsTitle
        ? deriveConversationTitle(text, opts.attachments?.[0]?.name || 'New Chat')
        : undefined;
      const c = await ensureConv(title);
      if (title) setConv((current) => (current && current.id === c.id ? { ...current, title: c.title || title } : current));
      const persistedAttachments = (opts.attachments || []).map(({ dataUrl, text, ...meta }) => meta); // metadata only; no base64/private content in DB
      const userMsg = { role: 'user', content: text, webSearch: !!opts.webSearch, imageGen: !!opts.imageGen, workflow: opts.workflow || null, attachments: persistedAttachments };
      const updated = await addMessage(c.id, userMsg);
      const hist = updated?.messages || [...messagesRef.current, userMsg];
      setMessages(hist);
      notifyConversationsChanged();
      // link uploaded attachments to the EXACT saved user message id; honest on failure (message+file preserved)
      const msgId = updated?.lastAddedMessage?.id || hist[hist.length - 1]?.id || null;
      for (const a of (opts.attachments || [])) {
        try { if (a?.id && msgId) await linkAttachmentToMessage(a.id, msgId); }
        catch (e) { setMessages((cur) => [...cur, { id: `attach-err-${Date.now()}`, role: 'ai', content: `[Attachment link failed] ${e?.message || 'unknown'}. Message and uploaded file preserved.`, error: true }]); }
      }
      if (opts.imageGen) { await runImageGeneration(c, text); return; }
      await runAssistant(c, hist, { webSearch: !!opts.webSearch, workflow: opts.workflow || null });
    } catch (e) {
      setMessages((cur) => [...cur, { id: `error-${Date.now()}`, role: 'ai', content: `[Backend error] ${e?.message || 'Unable to save this message.'}`, error: true }]);
    }
  }, [ensureConv, runAssistant, runImageGeneration]);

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

  const onDelete = useCallback(async (id) => {
    const c = convRef.current;
    if (!c) return;
    if (!window.confirm('Delete this message? This cannot be undone.')) return;
    try {
      const u = await deleteMessage(c.id, id);
      setMessages(u?.messages || messagesRef.current.filter((m) => m.id !== id));
      notifyConversationsChanged();
    } catch (error) {
      pushError(`[Delete error] ${error?.message || 'Unable to delete this message.'}`);
    }
  }, [deleteMessage, pushError]);

  const onRenameTitle = useCallback(async (value) => {
    const current = convRef.current;
    if (!current) return;
    const nextTitle = String(value || '').trim() || 'New Chat';
    try {
      await renameConversation(current.id, nextTitle);
      setConv((c) => (c ? { ...c, title: nextTitle } : c));
      notifyConversationsChanged();
    } catch (error) {
      pushError(`[Rename error] ${error?.message || 'Unable to rename this conversation.'}`);
    }
  }, [pushError]);

  const onTogglePin = useCallback(async () => {
    const current = convRef.current;
    if (!current) return;
    const nextPinned = !current.pinned;
    try {
      await pinConversation(current.id, nextPinned);
      setConv((c) => (c ? { ...c, pinned: nextPinned } : c));
      notifyConversationsChanged();
    } catch (error) {
      pushError(`[Pin error] ${error?.message || 'Unable to update this conversation.'}`);
    }
  }, [pushError]);

  const resetChat = useCallback(() => {
    setConv(null);
    setMessages([]);
    setTemporary(false);
    location.hash = '#/chat';
    notifyConversationsChanged();
  }, []);

  const onArchive = useCallback(async () => {
    const current = convRef.current;
    if (!current) return;
    if (!window.confirm('Archive this conversation? It will be hidden from Recents.')) return;
    try {
      await archiveConversation(current.id, true);
      resetChat();
    } catch (error) {
      pushError(`[Archive error] ${error?.message || 'Unable to archive this conversation.'}`);
    }
  }, [pushError, resetChat]);

  useEffect(() => {
    const handler = (event) => {
      const action = event?.detail?.action;
      const current = convRef.current;
      if (action === 'rename') {
        if (!current) return;
        setTitleDraft(current.title || 'New Chat');
        setEditingId('__title__');
      } else if (action === 'pin') {
        void onTogglePin();
      } else if (action === 'save') {
        const lastAi = [...messagesRef.current].reverse().find((m) => m.role === 'ai' && !m.error);
        if (lastAi) void onSave(lastAi.id);
      } else if (action === 'delete') {
        if (!current) return;
        if (!window.confirm(`Delete “${current.title || 'New Chat'}” and all of its messages?`)) return;
        deleteConversation(current.id).then(() => resetChat()).catch((error) => pushError(`[Delete error] ${error?.message || 'Unable to delete.'}`));
      } else if (action === 'temporary') {
        setTemporary((t) => !t);
      }
    };
    window.addEventListener('aether:chat-action', handler);
    return () => window.removeEventListener('aether:chat-action', handler);
  }, [onTogglePin, onSave, pushError, resetChat]);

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

  // Quick prompts prefill the real composer; the user still sends them.
  const quickPrompts = [
    {
      icon: 'wand', label: 'Build a website', desc: 'Plan and scaffold a responsive app',
      prompt: 'Build a complete responsive website end-to-end. Understand my goal; infer reasonable purpose, audience, and pages if not specified. Generate real source files, then use create_project to create a real project and save the source to private project-files. Do not claim success unless tools succeed.',
      options: { workflow: 'build-website' },
    },
    {
      icon: 'shield', label: 'Audit security', desc: 'Review code in authorized scope',
      prompt: 'Run a real security audit on the code/files provided in this conversation. Only assess systems I own or am explicitly authorized to test. Inspect available code, use read_file when attachments exist, identify concrete issues, severity, evidence, fixes, and residual risk. Never claim external scanning or success not performed.',
      options: { workflow: 'security-audit' },
    },
    {
      icon: 'image', label: 'Generate art', desc: 'Create art from a prompt',
      prompt: 'Generate a real image with the configured image provider: a luminous celestial library with obsidian shelves, golden runes and floating cyan dust, cinematic luxury concept art. Do not use a mock or demo.',
      options: { imageMode: true, workflow: 'generate-art' },
    },
    {
      icon: 'chart', label: 'Business strategy', desc: 'Research a go-to-market plan',
      prompt: 'Research current market signals with real web search and produce a practical, sourced go-to-market strategy for a small AI software product. Do not invent market data; clearly mark uncertainty.',
      options: { webSearch: true, workflow: 'business-strategy' },
    },
  ];

  return (
    <div className="chat">
      <Particles count={12} />
      <div className="chat-scroll">
        {opening ? (
          <div className="chat-inner" style={{ display: 'grid', placeItems: 'center', minHeight: '40vh', gap: 12 }}>
            <span className="spinner" aria-hidden="true" />
            <p className="muted">Opening conversation…</p>
            <div className="skeleton skeleton-line" aria-hidden="true" />
            <div className="skeleton skeleton-line short" aria-hidden="true" />
          </div>
        ) : empty ? (
          <MagicReveal className="welcome-shell">
            <section className="welcome" aria-label="AETHER AI welcome">
              <span className="welcome-mark spirit-avatar magic-glow crystal-float"><Icon name="sparkles" size={30} /></span>
              <p className="welcome-kicker">AETHER INTELLIGENCE · ARCANE INTERFACE</p>
              <h1 className="welcome-title glow-text">{greeting}</h1>
              <p className="welcome-subtitle">Ask anything, create images, search the web, or bring an agent into the conversation.</p>

              <div className="welcome-primary">
                <button type="button" className="btn btn-primary" onClick={() => composerRef.current?.focusComposer()}>
                  <Icon name="sparkles" size={15} /> Begin a conversation
                </button>
                <button type="button" className={`welcome-mode ${temporary ? 'on' : ''}`} onClick={toggleTemporary} aria-pressed={temporary}>
                  <Icon name={temporary ? 'check' : 'message'} size={14} />
                  {temporary ? 'Temporary chat on' : 'Temporary chat'}
                </button>
              </div>

              <div className="capability-head">
                <span>Quick spells</span>
                <span className="capability-line" />
              </div>
              <div className="prompt-grid">
                {quickPrompts.map((prompt) => (
                  <button
                    key={prompt.label}
                    type="button"
                    className="prompt-card"
                    onClick={() => composerRef.current?.setDraft(prompt.prompt, prompt.options || {})}
                  >
                    <span className="prompt-icon"><Icon name={prompt.icon} size={17} /></span>
                    <span className="capability-copy">
                      <strong>{prompt.label}</strong>
                      <small>{prompt.desc}</small>
                    </span>
                  </button>
                ))}
              </div>

              <div className="welcome-utilities" aria-label="Composer utilities">
                <button className="mini-btn" title="Focus composer" aria-label="Focus composer" type="button" onClick={() => composerRef.current?.focusComposer()}><Icon name="message" size={15} /></button>
                <button className="mini-btn" title="Image mode" aria-label="Image mode" type="button" onClick={() => { composerRef.current?.setImageModeEnabled(true); composerRef.current?.focusComposer(); }}><Icon name="image" size={15} /></button>
                <button className="mini-btn" title="Web search" aria-label="Web search" type="button" onClick={() => { composerRef.current?.setWebSearchEnabled(true); composerRef.current?.focusComposer(); }}><Icon name="globe" size={15} /></button>
                <button className="mini-btn" title="Attach file" aria-label="Attach file" type="button" onClick={() => composerRef.current?.openAttachments()}><Icon name="paperclip" size={15} /></button>
                <button className="mini-btn" title="Voice input" aria-label="Voice input" type="button" onClick={() => composerRef.current?.startVoice()}><Icon name="mic" size={15} /></button>
                <button className="mini-btn" title="AI agents" aria-label="AI agents" type="button" onClick={() => composerRef.current?.openAgentSelector()}><Icon name="bot" size={15} /></button>
              </div>

              <button type="button" className="welcome-link" onClick={() => { location.hash = '#/settings'; }}>
                <Icon name="bookmark" size={14} /> Manage memory & preferences
              </button>
            </section>
          </MagicReveal>
        ) : (
          <div className="chat-inner">
            {/* conversation title controls */}
            <div className="chat-meta-header" style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', marginBottom: 4 }}>
              {editingId === '__title__' ? (
                <input className="input" style={{ maxWidth: 320, textAlign: 'center' }} value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)} autoFocus
                  onBlur={() => { void onRenameTitle(titleDraft); setEditingId(null); }}
                  onKeyDown={(e) => { if (e.key === 'Enter') { void onRenameTitle(titleDraft); setEditingId(null); } }} />
              ) : (
                <button className="chip" onClick={() => { setTitleDraft(conv?.title || 'New Chat'); setEditingId('__title__'); }} title="Rename conversation">
                  {conv?.title || 'New Chat'} <Icon name="edit" size={12} />
                </button>
              )}
              {conv ? (
                <>
                  <button className="mini-btn" title={conv.pinned ? 'Unpin' : 'Pin'} onClick={() => void onTogglePin()} aria-pressed={conv.pinned}><Icon name="pin" size={14} /></button>
                  <button className="mini-btn" title="Archive" onClick={() => void onArchive()}><Icon name="library" size={14} /></button>
                </>
              ) : null}
              {temporary ? <span className="badge">temporary</span> : null}
              {agent ? <span className="badge" title="Active agent">agent: {agent.name}</span> : null}
              {project ? <span className="badge" title="Active project">project: {project.name}</span> : null}
              {activeSkills.length ? (
                <span className="skill-suggestions" aria-label="Active skills">
                  {activeSkills.map((s) => (
                    <span key={s.slug} className="badge skill-chip" title={s.description} aria-label={`Active skill: ${s.name}`}>
                      {s.name}
                    </span>
                  ))}
                </span>
              ) : null}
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
              <div className="msg ai"><span className="msg-avatar spirit-avatar"><Icon name="sparkles" size={15} /></span>
                <div className="bubble typing glass"><span /><span /><span /></div></div>
            ) : null}
            {recentError ? <div className="note-pill error-pill" style={{ margin: '0 auto' }} role="alert">{recentError}</div> : null}
            {savedFlash ? <div className="note-pill" style={{ margin: '0 auto' }}><Icon name="check" size={12} /> Saved</div> : null}
            <div ref={endRef} />
          </div>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', gap: 8, padding: '0 16px' }}>
        {streaming ? <button className="btn btn-outline btn-sm" onClick={stop}><Icon name="x" size={13} /> Stop generation</button> : null}
      </div>
      <ChatInput ref={composerRef} onSend={send} model={model} onModelChange={onModelChange} disabled={streaming} thinking={streaming} conversationId={conv?.id || null} agents={agents} agent={agent} onAgentChange={setAgent} />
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
