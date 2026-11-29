import { loadJSON, saveJSON, uid } from './storage.js';

// Saved / bookmarked messages + conversations (Project 2). Local; Project 3 DB.
const KEY = 'saved';

export function listSaved() { return loadJSON(KEY, []); }

export function saveMessage({ conversationId, messageId, content, title }) {
  const all = listSaved();
  const item = { id: uid('saved'), conversationId, messageId, content, title, createdAt: Date.now() };
  saveJSON(KEY, [item, ...all]);
  return item;
}

export function removeSaved(id) { saveJSON(KEY, listSaved().filter((s) => s.id !== id)); }
