import { loadJSON, saveJSON, uid } from './storage.js';
import { supabase, supabaseConfigured } from './supabase.js';

const KEY = 'saved';
function localSaved() { return loadJSON(KEY, []); }
function saveLocal(items) { saveJSON(KEY, items); }

async function currentUser() {
  if (!supabase || !supabaseConfigured()) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error) throw new Error(error.message);
  return data.user || null;
}

function fromRow(row) {
  return {
    id: row.id, conversationId: row.conversation_id, messageId: row.message_id,
    content: row.content || '', title: row.title || '', createdAt: row.created_at,
  };
}

export async function listSaved() {
  const user = await currentUser();
  if (user) {
    const { data, error } = await supabase.from('saved')
      .select('id,conversation_id,message_id,content,title,created_at')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []).map(fromRow);
  }
  return localSaved();
}

export async function saveMessage({ conversationId, messageId, content, title }) {
  const user = await currentUser();
  if (user) {
    const { data, error } = await supabase.from('saved').insert({
      user_id: user.id, conversation_id: conversationId, message_id: messageId,
      content, title,
    }).select('id,conversation_id,message_id,content,title,created_at').single();
    if (error) throw new Error(error.message);
    return fromRow(data);
  }
  const item = { id: uid('saved'), conversationId, messageId, content, title, createdAt: Date.now() };
  saveLocal([item, ...localSaved()]);
  return item;
}

export async function removeSaved(id) {
  const user = await currentUser();
  if (user) {
    const { error } = await supabase.from('saved').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }
  saveLocal(localSaved().filter((item) => item.id !== id));
}
