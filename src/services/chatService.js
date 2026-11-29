import { loadJSON, saveJSON, uid } from './storage.js';
import { api, backendConfigured } from './backend.js';

// Chat service (Project 2). 
// FULL CONNECT: when backendConfigured (VITE_API_BASE), use Project 3 backend;
// otherwise local-first (localStorage). Same async API either way.
const KEY = 'conversations';

function localAll() { return loadJSON(KEY, []); }
function localSave(all) { saveJSON(KEY, all); }

function fromBackendRow(r) {
  return {
    id: r.id, title: r.title, pinned: !!r.pinned, archived: !!r.archived,
    createdAt: r.created_at, updatedAt: r.updated_at, messages: [],
  };
}

// ---------- conversations ----------
export async function listConversations() {
  if (backendConfigured()) {
    const r = await api('/api/conversations');
    if (r.ok && Array.isArray(r.data)) return r.data.map(fromBackendRow);
  }
  return localAll();
}

export async function getConversation(id) {
  if (backendConfigured()) {
    const r = await api(`/api/conversations/${id}/messages`);
    const convs = await listConversations();
    const conv = convs.find((c) => c.id === id) || null;
    if (conv) conv.messages = (r.ok ? r.data : []).map((m) => ({ id: m.id, role: m.role === 'assistant' ? 'ai' : m.role, content: m.content, createdAt: m.created_at }));
    return conv;
  }
  return localAll().find((c) => c.id === id) || null;
}

export async function createConversation({ title = 'New Chat', agentId = null, projectId = null, temporary = false } = {}) {
  const conv = { id: uid('chat'), title, agentId, projectId, temporary, pinned: false, archived: false, folder: null, createdAt: Date.now(), updatedAt: Date.now(), messages: [] };
  if (temporary) return conv;
  if (backendConfigured()) {
    const r = await api('/api/conversations', { method: 'POST', body: { title } });
    if (r.ok && r.data) return { ...conv, id: r.data.id };
  }
  const all = localAll(); localSave([conv, ...all]);
  return conv;
}

export async function updateConversation(id, patch) {
  if (backendConfigured()) {
    const body = {}; if (patch.title != null) body.title = patch.title; if (patch.pinned != null) body.pinned = patch.pinned; if (patch.archived != null) body.archived = patch.archived;
    await api(`/api/conversations/${id}`, { method: 'PATCH', body });
    const convs = await listConversations(); return convs.find((c) => c.id === id) || null;
  }
  const all = localAll(); const i = all.findIndex((c) => c.id === id); if (i === -1) return null;
  all[i] = { ...all[i], ...patch, updatedAt: Date.now() }; localSave(all); return all[i];
}

export async function renameConversation(id, title) { return updateConversation(id, { title }); }
export async function pinConversation(id, pinned) { return updateConversation(id, { pinned }); }
export async function archiveConversation(id, archived) { return updateConversation(id, { archived }); }
export async function setConversationFolder(id, folder) { // folder: local-only concept; keep local mirror
  if (!backendConfigured()) return updateConversation(id, { folder });
  return updateConversation(id, {});
}

export async function deleteConversation(id) {
  if (backendConfigured()) { await api(`/api/conversations/${id}`, { method: 'DELETE' }); return; }
  localSave(localAll().filter((c) => c.id !== id));
}

export async function searchConversations(query) {
  const q = (query || '').trim();
  if (backendConfigured()) { const r = await api('/api/conversations/search?q=' + encodeURIComponent(q)); if (r.ok && Array.isArray(r.data)) return r.data.map(fromBackendRow); }
  const ql = q.toLowerCase();
  return localAll().filter((c) => c.title?.toLowerCase().includes(ql) || c.messages?.some((m) => m.content?.toLowerCase().includes(ql)));
}

// ---------- messages ----------
export async function addMessage(id, message) {
  if (backendConfigured()) {
    await api(`/api/conversations/${id}/messages`, { method: 'POST', body: { role: message.role === 'ai' ? 'assistant' : message.role, content: message.content } });
    return getConversation(id);
  }
  const conv = localAll().find((c) => c.id === id); if (!conv) return null;
  const msg = { id: uid('msg'), createdAt: Date.now(), ...message };
  const updated = { ...conv, messages: [...(conv.messages || []), msg], updatedAt: Date.now() };
  const all = localAll().map((c) => (c.id === id ? updated : c)); localSave(all); return updated;
}

export async function updateMessage(id, messageId, patch) {
  if (backendConfigured()) { await api(`/api/conversations/${id}/messages/${messageId}`, { method: 'PATCH', body: { content: patch.content } }); return getConversation(id); }
  const conv = localAll().find((c) => c.id === id); if (!conv) return null;
  const updated = { ...conv, messages: conv.messages.map((m) => (m.id === messageId ? { ...m, ...patch } : m)), updatedAt: Date.now() };
  localSave(localAll().map((c) => (c.id === id ? updated : c))); return updated;
}

export async function deleteMessage(id, messageId) {
  if (backendConfigured()) { await api(`/api/conversations/${id}/messages/${messageId}`, { method: 'DELETE' }); return getConversation(id); }
  const conv = localAll().find((c) => c.id === id); if (!conv) return null;
  const updated = { ...conv, messages: conv.messages.filter((m) => m.id !== messageId), updatedAt: Date.now() };
  localSave(localAll().map((c) => (c.id === id ? updated : c))); return updated;
}

export async function copyMessage(id, messageId) {
  const conv = await getConversation(id);
  return conv?.messages.find((m) => m.id === messageId)?.content ?? '';
}
