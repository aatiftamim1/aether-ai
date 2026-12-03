import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import ChatInput from '../components/ChatInput.jsx';
import Message from '../components/Message.jsx';
import MagicReveal from '../components/MagicReveal.jsx';
import {
  createConversation, updateConversation, addMessage, updateMessage,
  deleteMessage, deleteConversation, getConversation, renameConversation,
  pinConversation, archiveConversation, deriveConversationTitle, notifyConversationsChanged,
} from '../services/chatService.js';
import { runAgent } from '../services/agentRuntime.js';
import { streamChat } from '../services/llm.js';
import { linkAttachmentToMessage, readAttachmentContent, deleteAttachment, uploadAttachment, createSignedDownloadUrl } from '../services/attachmentService.js';
import { generateImage } from '../services/imageService.js';
import { getAgent, getDefaultAgent, listAgents } from '../services/agentService.js';
import { getProject } from '../services/projectService.js';
import { saveMessage } from '../services/savedService.js';
import { getActiveMemoryContext } from '../services/memoryService.js';
import { selectSkills, formatSkillContextMessage } from '../services/skillService.js';
import { notify } from '../services/notify.js';
import { recordAgentRun } from '../services/agentRunHistory.js';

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
  const [coreActive, setCoreActive] = useState(true);
  const [particleCount, setParticleCount] = useState(80);
  const [glowIntensity, setGlowIntensity] = useState(55);
  const [animationSpeed, setAnimationSpeed] = useState(1);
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
    let preferred = null;
    try { preferred = localStorage.getItem('aether.selectedAgent'); } catch { /* ignore */ }
    const selected = preferred ? getAgent(preferred).catch(() => null) : Promise.resolve(null);
    selected
      .then((row) => row || getDefaultAgent())
      .then((row) => { if (active) setAgent(row); })
      .catch(() => { /* no default agent is a valid state */ });
    listAgents()
      .then((rows) => { if (active) setAgents(rows); })
      .catch(() => { /* agent list unavailable */ });
    return () => { active = false; };
  }, []);

  // The inspector and Agent Studio both publish a real agent selection here.
  // Without this listener the selection was ignored by the chat runtime.
  useEffect(() => {
    const onAgentSelect = (event) => {
      const agentId = event?.detail?.agentId;
      if (!agentId) {
        setAgent(null);
        try { localStorage.removeItem('aether.selectedAgent'); } catch { /* ignore */ }
        return;
      }
      getAgent(agentId)
        .then((row) => {
          if (!row) return;
          setAgent(row);
          try { localStorage.setItem('aether.selectedAgent', agentId); } catch { /* ignore */ }
        })
        .catch(() => { /* keep the current agent if the lookup fails */ });
    };
    window.addEventListener('aether:agent-select', onAgentSelect);
    return () => window.removeEventListener('aether:agent-select', onAgentSelect);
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
    setConv(c);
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
      // Normal assistant turns stream token-by-token. Explicit tool-enabled agents
      // and workflow runs retain the bounded multi-step tool runtime.
      const useAgentTools = Boolean(workflow) || (Array.isArray(agent?.tools) && agent.tools.length > 0);
      if (!useAgentTools) {
        const full = await streamChat({
          messages: chatMessages, model, webSearch, temperature, signal: controller.signal,
          onToken: (_token, accumulated) => {
            setMessages((cur) => cur.map((m) => (m.id === aiId ? { ...m, content: accumulated } : m)));
          },
        });
        setMessages((cur) => cur.map((m) => (m.id === aiId ? { ...m, content: full } : m)));
        if (aiId) await updateMessage(c.id, aiId, { content: full });
      } else {
        const finalUser = chatMessages[chatMessages.length - 1];
        const goal = typeof finalUser?.content === 'string' ? finalUser.content : (finalUser?.content || []).filter((x) => x?.type === 'text').map((x) => x.text).join('\n');
        const historyForAgent = chatMessages.slice(0, -1);
        const result = await runAgent({
          goal, history: historyForAgent, model, agent, temperature, signal: controller.signal, attachments: allAttachments, webSearch, workflow,
          onEvent: () => { /* real tool events handled inside agent runtime; no fake success */ },
        });
        const full = result?.content || '';
        setMessages((cur) => cur.map((m) => (m.id === aiId ? { ...m, content: full } : m)));
        if (aiId) await updateMessage(c.id, aiId, { content: full });
        void recordAgentRun({ agentId: agent?.id, agentName: agent?.name || 'Agent', goal: text, ok: true, steps: result?.steps || 0, toolCalls: Array.isArray(result?.toolResults) ? result.toolResults.length : 0 }).catch(() => {});
      }
    } catch (e) {
      const errMsg = e?.message || String(e);
      void updateMessage(c.id, aiId, { content: `[Error] ${errMsg}`, error: true });
      setMessages((cur) => cur.map((m) => (m.id === aiId ? { ...m, content: `[Error] ${errMsg}`, error: true } : m)));
      if (useAgentFlow) void recordAgentRun({ agentId: agent?.id, agentName: agent?.name || 'Agent', goal: text, ok: false, steps: 0, toolCalls: 0, error: errMsg }).catch(() => {});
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
      // Send AI response through SSE stream with real-time token display
      let accumulated = '';
      const onToken = (tokenText, full) => {
        accumulated = full;
        setMessages((cur) => cur.map((m) => m.id === aiId ? { ...m, content: accumulated } : m));
      };
      const streamResult = await streamChat({
        messages: hist,
        model,
        webSearch: !!opts.webSearch,
        onToken,
      });
    } catch (e) {
      setMessages((cur) => [...cur, { id: `error-${Date.now()}`, role: 'ai', content: `[Backend error] ${e?.message || 'Unable to save this message.'}`, error: true }]);
    }
  }, [ensureConv, runAssistant, runImageGeneration]);

  const stop = useCallback(() => { abortRef.current?.abort(); setStreaming(false); }, []);

  const onCopy = useCallback(async (id) => {
    const m = messagesRef.current.find((x) => x.id === id);
    if (!m) return;
    const text = String(m.content || '');
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
      else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        if (!ok) throw new Error('Copy command was rejected.');
      }
      notify('Copied to clipboard', 'success');
    } catch (e) {
      notify(e?.message || 'Copy failed', 'error');
      throw e;
    }
  }, []);

  const onRegenerate = useCallback(async (id) => {
    if (!convRef.current || streamingRef.current) return;
    // find last user message before this AI message
    const idx = messagesRef.current.findIndex((m) => m.id === id);
    const before = messagesRef.current.slice(0, idx).filter((m) => m.role === 'user');
    const lastUser = before[before.length - 1];
    if (!lastUser) return;
    try {
      // drop this AI message + regenerate from history up to it
      await deleteMessage(convRef.current.id, id);
      const trimmed = messagesRef.current.slice(0, idx);
      setMessages(trimmed);
      if (lastUser.imageGen) {
        await runImageGeneration(convRef.current, lastUser.content || '');
        return;
      }
      await runAssistant(convRef.current, trimmed, {
        webSearch: !!lastUser.webSearch,
        workflow: lastUser.workflow || null,
      });
    } catch (error) {
      pushError(`[Regenerate error] ${error?.message || 'Unable to regenerate this response.'}`);
    }
  }, [deleteMessage, runAssistant, runImageGeneration, pushError]);

  const onSave = useCallback(async (id) => {
    const m = messagesRef.current.find((x) => x.id === id); const c = convRef.current; if (!m || !c) return;
    try {
      await saveMessage({ conversationId: c.id, messageId: id, content: m.content, title: c.title });
      setSavedFlash(true); setTimeout(() => setSavedFlash(false), 1200);
      notify('Saved to Library', 'success');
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
      notify('Message deleted', 'success');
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
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(attachmentId));
    try {
      if (isUuid) await deleteAttachment(attachmentId);
      setMessages((cur) => cur.map((m) => ({ ...m, attachments: (m.attachments || []).filter((a) => a?.id !== attachmentId) })));
    } catch (e) {
      setMessages((cur) => [...cur, { id: `attach-delete-err-${Date.now()}`, role: 'ai', content: `[Attachment delete failed] ${e?.message || 'unknown'}`, error: true }]);
    }
  }, [deleteAttachment]);

  const onEdit = useCallback((id) => { setEditingId(id); }, []);

  const submitEdit = useCallback(async (id, newText) => {
    const c = convRef.current; if (!c) return;
    const idx = messagesRef.current.findIndex((m) => m.id === id);
    if (idx < 0) return;
    const original = messagesRef.current[idx] || {};
    const trimmed = messagesRef.current.slice(0, idx); // drop edited + everything after
    try {
      // persist: rebuild conversation messages
      await updateConversation(c.id, { messages: trimmed });
      const nextUserMsg = {
        role: 'user',
        content: newText,
        webSearch: !!original.webSearch,
        imageGen: !!original.imageGen,
        workflow: original.workflow || null,
        attachments: Array.isArray(original.attachments) ? original.attachments : [],
      };
      const withEdit = await addMessage(c.id, nextUserMsg);
      const nextMessages = withEdit?.messages || [...trimmed, { ...nextUserMsg, id }];
      setMessages(nextMessages);
      setEditingId(null);
      if (nextUserMsg.imageGen) {
        await runImageGeneration(c, newText);
        return;
      }
      await runAssistant(c, nextMessages, {
        webSearch: !!nextUserMsg.webSearch,
        workflow: nextUserMsg.workflow || null,
      });
    } catch (error) {
      pushError(`[Edit error] ${error?.message || 'Unable to edit this message.'}`);
    }
  }, [updateConversation, addMessage, runAssistant, runImageGeneration, pushError]);

  const toggleTemporary = useCallback(() => { setTemporary((t) => !t); }, []);

    return (
    <div className="chat">
      <div className="chat-scroll">
        {opening ? (
          <div className="chat-inner" style={{ display: 'grid', placeItems: 'center', minHeight: '40vh', gap: 12 }}>
            <span className="spinner" aria-hidden="true" />
            <p className="muted">Opening conversation…</p>
            <div className="skeleton skeleton-line" aria-hidden="true" />
            <div className="skeleton skeleton-line short" aria-hidden="true" />
          </div>
        ) : empty ? (
          <div className="aether-launcher">
            <div className="aether-core" style={{display:'block'}} aria-hidden="true" role="status"
              data-width={window.innerWidth} data-height={window.innerHeight}
              data-particles={particleCount} data-glow={glowIntensity} data-speed={animationSpeed} />
            <div className="core-controls" style={{marginTop:16,textAlign:'center'}}>
              <button className="btn btn-sm btn-outline" onClick={() => setParticleCount(c=>Math.max(20,c+5))}>+ Particles</button>
              <button className="btn btn-sm btn-outline" onClick={() => setParticleCount(c=>Math.max(20,c-5))}>- Particles</button>
              <span style={{margin:0 12px}}>·</span>
              <button className="btn btn-sm btn-outline" onClick={() => setGlowIntensity(c=>Math.min(80,c+5))}>+ Glow</button>
              <button className="btn btn-sm btn-outline" onClick={() => setGlowIntensity(c=>Math.max(10,c-5))}>- Glow</button>
            </div>
            <p className="muted" style={{fontSize:'.76rem',marginTop:8,textAlign:'center'}}>
              AETHER AI
            </p>
          </div>
          {empty ? (
          <MagicReveal className="welcome-shell">
            <section className="welcome" aria-label="AETHER AI chat">
              <span className="welcome-mark spirit-avatar magic-glow"><Icon name="sparkles" size={26} /></span>
              <h1 className="welcome-title">How can I help you today?</h1>
              <p className="welcome-subtitle">Ask anything. Your conversation starts here.</p>
            </section>
          </MagicReveal>
        ) : (
          <div className="chat-inner">
            <div className="launcher-grid" style={{marginTop:32,display:'grid',gridTemplateColumns:'repeat(auto-fill',minmax(240px,1fr))',gap:24,padding:24}}>
              <a href="#/chat" className="launcher-card" style={{cursor:'pointer',background:'var(--glass)',border:'1px solid var(--border)',borderRadius:20;padding:24px,transition:'transform .2s ease,box-shadow .2s ease'}}" onMouseOver=this.style.transform='translateY(-4px)' onMouseOut=this.style.transform='translateY(0)'>
                <div style={{fontSize:32,marginBottom:12,display:'block'}}><Icon name="message" size={20}/></Icon></div>
                <div><div style={{fontSize:14,fontWeight:600,color:'var(--text)',marginBottom:4}}>Chat</div><div style={{fontSize:12,color:'var(--muted)',lineHeight:1.4}}>AI conversations with streaming responses</div></div>
              </a>
              <a href="#/agents" className="launcher-card" style={{cursor:'pointer'}}><Icon name="bot" size={20}/> <div style={{fontSize:14,fontWeight:600,color:'var(--text)',marginBottom:4}}>Agents</div><div style={{fontSize:12,color:'var(--muted)',lineHeight:1.4}}>Create and manage custom AI agents</div></a>
              <a href="#/software-studio" className="launcher-card" style={{cursor:'pointer'}}><Icon name="code" size={20}/> <div style={{fontSize:14,fontWeight:600,color:'var(--text)',marginBottom:4}}>Software Studio</div><div style={{fontSize:12,color:'var(--muted)',lineHeight:1.4}}>Code generation and editing</div></a>
              <a href="#/website-builder" className="launcher-card" style={{cursor:'pointer'}}><Icon name="globe" size={20}/> <div style={{fontSize:14,fontWeight:600,color:'var(--text)',marginBottom:4}}>Website Builder</div><div style={{fontSize:12,color:'var(--muted)',lineHeight:1.4}}>Build responsive websites</div></a>
              <a href="#/app-builder" className="launcher-card" style={{cursor:'pointer'}}><Icon name="layout" size={20}/> <div style={{fontSize:14,fontWeight:600,color:'var(--text)',marginBottom:4}}>App Builder</div><div style={{fontSize:12,color:'var(--muted)',lineHeight:1.4}}>Prototype interactive applications</div></a>
              <a href="#/projects" className="launcher-card" style={{cursor:'pointer'}}><Icon name="folder" size={20}/> <div style={{fontSize:14,fontWeight:600,color:'var(--text)',marginBottom:4}}>Projects</div><div style={{fontSize:12,color:'var(--muted)',lineHeight:1.4}}>Organize and manage projects</div></a>
              <a href="#/business" className="launcher-card" style={{cursor:'pointer'}}><Icon name="chart" size={20}/> <div style={{fontSize:14,fontWeight:600,color:'var(--text)',marginBottom:4}}>Business</div><div style={{fontSize:12,color:'var(--muted)',lineHeight:1.4}}>Earnings ledger and business plans</div></a>
              <a href="#/marketplace" className="launcher-card" style={{cursor:'pointer'}}><Icon name="store" size={20}/> <div style={{fontSize:14,fontWeight:600,color:'var(--text)',marginBottom:4}}>Marketplace</div><div style={{fontSize:12,color:'var(--muted)',lineHeight:1.4}}>Plugins and integrations</div></a>
              <a href="#/themes" className="launcher-card" style={{cursor:'pointer'}}><Icon name="sparkles" size={20}/> <div style={{fontSize:14,fontWeight:600,color:'var(--text)',marginBottom:4}}>Themes</div><div style={{fontSize:12,color:'var(--muted)',lineHeight:1.4}}>Realms, palettes and launcher styles</div></a>
              <a href="#/cyber-lab" className="launcher-card" style={{cursor:'pointer'}}><Icon name="shield" size={20}/> <div style={{fontSize:14,fontWeight:600,color:'var(--text)',marginBottom:4}}>Cyber Lab</div><div style={{fontSize:12,color:'var(--muted)',lineHeight:1.4}}>Security tools and analysis</div></a>
              <a href="#/explore" className="launcher-card" style={{cursor:'pointer'}}><Icon name="compass" size={20}/> <div style={{fontSize:14,fontWeight:600,color:'var(--text)',marginBottom:4}}>Explore</div><div style={{fontSize:12,color:'var(--muted)',lineHeight:1.4}}>AI tools and utilities</div></a>
            </div>
          </div>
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
                  <button type="button" className="mini-btn" title={conv.pinned ? 'Unpin' : 'Pin'} aria-label={conv.pinned ? 'Unpin conversation' : 'Pin conversation'} onClick={() => void onTogglePin()} aria-pressed={conv.pinned}><Icon name="pin" size={14} /></button>
                  <button type="button" className="mini-btn" title="Archive" aria-label="Archive conversation" onClick={() => void onArchive()}><Icon name="library" size={14} /></button>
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
                <Message key={m.id} id={m.id} role={m.role} content={m.content} attachments={m.attachments} error={!!m.error}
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
        {streaming ? <button type="button" className="btn btn-outline btn-sm" onClick={stop}><Icon name="x" size={13} /> Stop generation</button> : null}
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
        <textarea className="textarea" aria-label="Edit message" value={t} onChange={(e) => setT(e.target.value)} autoFocus />
        <div style={{ display: 'flex', gap: 6, marginTop: 6, justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onSubmit(t)}>Save & submit</button>
          <button type="button" className="btn btn-outline btn-sm" onClick={onCancel}>Cancel</button>
        </div>
      </div></div>
  );
}
