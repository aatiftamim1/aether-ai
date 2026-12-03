import { loadJSON, saveJSON, uid } from './storage.js';
import { supabase, supabaseConfigured } from './supabase.js';

const KEY = 'conversations';
const transientConversations = new Map();

const ATTACHMENT_METADATA_FIELDS = new Set([
  'id', 'user_id', 'conversation_id', 'message_id', 'storage_path',
  'name', 'type', 'size', 'created_at',
]);

// Defense in depth: never persist file bytes, data URLs, or extracted file text
// inside message attachment metadata (cloud, local, or temporary chat).
export function sanitizeAttachmentMetadata(attachments) {
  if (!Array.isArray(attachments)) return [];
  return attachments.filter((item => item && typeof item === 'object')).map((item) =>
    Object.fromEntries(Object.entries(item).filter(([key, value]) =>
      ATTACHMENT_METADATA_FIELDS.has(key) && value !== undefined
    ))
  );
}

function localAll() { return loadJSON(KEY, []); }
function localSave(all) { saveJSON(KEY, all); }

/** Turn the first user message into a readable conversation title. */
export function deriveConversationTitle(text, fallback = 'New Chat', maxLength = 60) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  const withoutMarkup = clean.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();
  const base = withoutMarkup || clean;
  if (!base || base === '(attachment)') return fallback;
  if (base.length <= maxLength) return base;
  return `${base.slice(0, maxLength - 1).trimEnd()}…`;
}

/** Notify mounted UI (sidebar, dashboard) that conversation data changed. */
export function notifyConversationsChanged() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event('aether:conversations-changed'));
}

async function currentUser() {
  // Keep local-only storage only when the backend is not configured at all.
  // Once Supabase is configured, a signed-out session must not silently fall
  // back to local demo data or write cloud-intended conversations to storage.
  if (!supabase || !supabaseConfigured()) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error) throw new Error(error.message);
  if (!data?.user) {
    throw new Error('Authentication required. Sign in to use cloud conversations.');
  }
  return data.user;
}

function fromBackendMessage(row) {
  return {
    id: row.id,
    role: row.role === 'assistant' ? 'ai' : row.role,
    content: row.content,
    attachments: row.attachments || [],
    createdAt: row.created_at,
  };
}

function fromBackendRow(row, messages = []) {
  return {
    id: row.id,
    title: row.title,
    agentId: row.agent_id,
    projectId: row.project_id,
    folder: row.folder,
    pinned: !!row.pinned,
    archived: !!row.archived,
    temporary: !!row.temporary,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    messages,
  };
}

export async function listConversations() {
  const user = await currentUser();
  if (user) {
    const { data, error } = await supabase.from('conversations')
      .select('id,title,agent_id,project_id,folder,pinned,archived,temporary,created_at,updated_at')
      .eq('temporary', false)
      .order('updated_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []).map((row) => fromBackendRow(row));
  }
  return localAll().filter((item) => !item.temporary);
}

/** Safely remove empty conversations (0 messages) older than 5 minutes. Never touches pinned/archived/saved. */
export async function cleanupEmptyConversations() {
  const user = await currentUser();
  if (!user) return;
  try {
    const { data: convs, error } = await supabase.from('conversations')
      .select('id,created_at,pinned,archived')
      .eq('temporary', false)
      .eq('pinned', false)
      .eq('archived', false);
    if (error || !convs?.length) return;
    const cutoff = Date.now() - 5 * 60 * 1000;
    const candidates = convs.filter((c) => new Date(c.created_at).getTime() < cutoff);
    for (const c of candidates) {
      const { count, error: countError } = await supabase.from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('conversation_id', c.id);
      if (countError) continue;
      if (count === 0) {
        await supabase.from('conversations').delete().eq('id', c.id).eq('user_id', user.id);
      }
    }
  } catch { /* safe: never throw */ }
}

export async function getConversation(id) {
  if (transientConversations.has(id)) return transientConversations.get(id);
  const user = await currentUser();
  if (user) {
    const { data: row, error } = await supabase.from('conversations')
      .select('id,title,agent_id,project_id,folder,pinned,archived,temporary,created_at,updated_at')
      .eq('id', id).maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) return null;
    const { data: rows, error: messageError } = await supabase.from('messages')
      .select('id,role,content,attachments,created_at')
      .eq('conversation_id', id)
      .order('created_at', { ascending: true });
    if (messageError) throw new Error(messageError.message);
    return fromBackendRow(row, (rows || []).map(fromBackendMessage));
  }
  return localAll().find((item) => item.id === id) || null;
}

export async function createConversation({ title = 'New Chat', agentId = null, projectId = null, temporary = false } = {}) {
  const now = Date.now();
  const local = {
    id: uid('chat'), title, agentId, projectId, temporary, pinned: false,
    archived: false, folder: null, createdAt: now, updatedAt: now, messages: [],
  };
  if (temporary) {
    transientConversations.set(local.id, local);
    return local;
  }
  const user = await currentUser();
  if (user) {
    const { data, error } = await supabase.from('conversations').insert({
      user_id: user.id, title, agent_id: agentId, project_id: projectId,
    }).select('id,title,agent_id,project_id,folder,pinned,archived,temporary,created_at,updated_at').single();
    if (error) throw new Error(error.message);
    return fromBackendRow(data);
  }
  localSave([local, ...localAll()]);
  return local;
}

export async function updateConversation(id, patch) {
  if (transientConversations.has(id)) {
    const current = transientConversations.get(id);
    const next = { ...current, ...patch, updatedAt: Date.now() };
    transientConversations.set(id, next);
    return next;
  }
  const user = await currentUser();
  if (user) {
    if (Array.isArray(patch.messages)) {
      const { data: existing, error: readError } = await supabase.from('messages')
        .select('id').eq('conversation_id', id);
      if (readError) throw new Error(readError.message);
      const keep = new Set(patch.messages.map((message) => message.id).filter(Boolean));
      const removeIds = (existing || []).map((row) => row.id).filter((messageId) => !keep.has(messageId));
      if (removeIds.length) {
        const { error } = await supabase.from('messages').delete().in('id', removeIds);
        if (error) throw new Error(error.message);
      }
    }
    const values = {};
    if (patch.title != null) values.title = patch.title;
    if (patch.pinned != null) values.pinned = patch.pinned;
    if (patch.archived != null) values.archived = patch.archived;
    if (patch.folder !== undefined) values.folder = patch.folder;
    if (patch.agentId !== undefined) values.agent_id = patch.agentId;
    if (patch.projectId !== undefined) values.project_id = patch.projectId;
    if (Object.keys(values).length) {
      const { error } = await supabase.from('conversations').update(values).eq('id', id);
      if (error) throw new Error(error.message);
    }
    return getConversation(id);
  }
  const all = localAll();
  const index = all.findIndex((item) => item.id === id);
  if (index < 0) return null;
  all[index] = { ...all[index], ...patch, updatedAt: Date.now() };
  localSave(all);
  return all[index];
}

export async function renameConversation(id, title) { return updateConversation(id, { title }); }
export async function pinConversation(id, pinned) { return updateConversation(id, { pinned }); }
export async function archiveConversation(id, archived) { return updateConversation(id, { archived }); }
export async function setConversationFolder(id, folder) { return updateConversation(id, { folder }); }

export async function deleteConversation(id) {
  if (transientConversations.has(id)) {
    transientConversations.delete(id);
    return;
  }
  const user = await currentUser();
  if (user) {
    const { error } = await supabase.from('conversations').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }
  localSave(localAll().filter((item) => item.id !== id));
}

export async function searchConversations(query) {
  const q = (query || '').trim();
  const user = await currentUser();
  if (user) {
    let request = supabase.from('conversations')
      .select('id,title,agent_id,project_id,folder,pinned,archived,temporary,created_at,updated_at')
      .eq('temporary', false)
      .order('updated_at', { ascending: false });
    if (q) request = request.ilike('title', `%${q.replace(/[%_]/g, '\\$&')}%`);
    const { data, error } = await request;
    if (error) throw new Error(error.message);
    return (data || []).map((row) => fromBackendRow(row));
  }
  const ql = q.toLowerCase();
  return localAll().filter((item) => item.title?.toLowerCase().includes(ql) || item.messages?.some((message) => message.content?.toLowerCase().includes(ql)));
}

export async function addMessage(id, message) {

/**
 * Send a message through the SSE chat endpoint.
 * Uses the server-side chat function which returns text/event-stream responses.
 * @param conversationId - The conversation ID
 * @param message - The user message content
 * @param options - Optional parameters (webSearch, imageGen, workflow)
 * @returns Promise with the SSE response
 */

  const safeMessage = { ...message, attachments: sanitizeAttachmentMetadata(message.attachments) };
  if (transientConversations.has(id)) {
    const conversation = transientConversations.get(id);
    const nextMessage = { id: uid('msg'), createdAt: Date.now(), ...safeMessage };
    const next = { ...conversation, messages: [...conversation.messages, nextMessage], updatedAt: Date.now() };
    transientConversations.set(id, next);
    return { ...next, lastAddedMessage: nextMessage };
  }
  const user = await currentUser();
  if (user) {
    const { data, error } = await supabase.from('messages').insert({
      conversation_id: id,
      user_id: user.id,
      role: message.role === 'ai' ? 'assistant' : message.role,
      content: safeMessage.content || '',
      attachments: safeMessage.attachments,
    }).select('id,role,content,attachments,created_at').single();
    if (error) throw new Error(error.message);
    const conv = await getConversation(id);
    return conv ? { ...conv, lastAddedMessage: { id: data.id, role: data.role==='assistant'?'ai':data.role, content: data.content, attachments: data.attachments||[], createdAt: data.created_at } } : conv;
  }
  const conversation = localAll().find((item) => item.id === id);
  if (!conversation) return null;
  const nextMessage = { id: uid('msg'), createdAt: Date.now(), ...safeMessage };
  const next = { ...conversation, messages: [...(conversation.messages || []), nextMessage], updatedAt: Date.now() };
  localSave(localAll().map((item) => item.id === id ? next : item));
  return { ...next, lastAddedMessage: nextMessage };
}

export async function updateMessage(id, messageId, patch) {
  if (transientConversations.has(id)) {
    const conversation = transientConversations.get(id);
    const next = { ...conversation, messages: conversation.messages.map((message) => message.id === messageId ? { ...message, ...patch } : message), updatedAt: Date.now() };
    transientConversations.set(id, next);
    return next;
  }
  const user = await currentUser();
  if (user) {
    const { error } = await supabase.from('messages').update({ content: patch.content }).eq('id', messageId).eq('conversation_id', id);
    if (error) throw new Error(error.message);
    return getConversation(id);
  }
  const conversation = localAll().find((item) => item.id === id);
  if (!conversation) return null;
  const next = { ...conversation, messages: conversation.messages.map((message) => message.id === messageId ? { ...message, ...patch } : message), updatedAt: Date.now() };
  localSave(localAll().map((item) => item.id === id ? next : item));
  return next;
}

export async function deleteMessage(id, messageId) {
  if (transientConversations.has(id)) {
    const conversation = transientConversations.get(id);
    const next = { ...conversation, messages: conversation.messages.filter((message) => message.id !== messageId), updatedAt: Date.now() };
    transientConversations.set(id, next);
    return next;
  }
  const user = await currentUser();
  if (user) {
    const { error } = await supabase.from('messages').delete().eq('id', messageId).eq('conversation_id', id);
    if (error) throw new Error(error.message);
    return getConversation(id);
  }
  const conversation = localAll().find((item) => item.id === id);
  if (!conversation) return null;
  const next = { ...conversation, messages: conversation.messages.filter((message) => message.id !== messageId), updatedAt: Date.now() };
  localSave(localAll().map((item) => item.id === id ? next : item));
  return next;
}

export async function copyMessage(id, messageId) {
  const conversation = await getConversation(id);
  return conversation?.messages.find((message) => message.id === messageId)?.content ?? '';
}


/**
 * Send a message through the SSE chat endpoint.
 * Uses the server-side chat function which returns text/event-stream responses.
 * @param conversationId - The conversation ID
 * @param message - The user message content
 * @param options - Optional parameters (webSearch, imageGen, workflow)
 * @returns Promise with the SSE response
 */

export async function sendMessageSSE(conversationId: string, message: string, options = {}) {
  if (!supabaseConfigured()) return null;
  const { data, error } = await supabase.from('messages').insert({
    conversation_id: conversationId,
    user_id: (await currentUser())?.id,
    role: 'user',
    content: message,
  }).select();
  if (error) throw error;
  return data;
}