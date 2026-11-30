import { loadJSON, saveJSON, uid } from './storage.js';
import { supabase, supabaseConfigured } from './supabase.js';

// Library supports browser-local demo mode and authenticated private Supabase storage.
const KEY = 'library';
export const LIBRARY_BUCKET = 'library-files';
export const LIBRARY_MAX_BYTES = 20 * 1024 * 1024;
const LIBRARY_FIELDS = 'id,user_id,name,type,size,folder,kind,storage_path,created_at';

export function listLibrary() { return loadJSON(KEY, []); }

export function addLibraryItem({ name, type, size, dataUrl, folder = 'General', kind = 'file' }) {
  const item = { id: uid('lib'), name, type, size, dataUrl, folder, kind, createdAt: Date.now() };
  saveJSON(KEY, [item, ...listLibrary()]); return item;
}

export function removeLibraryItem(id) { saveJSON(KEY, listLibrary().filter((i) => i.id !== id)); }

export function searchLibrary(query) {
  const q = (query || '').trim().toLowerCase();
  return listLibrary().filter((i) => i.name.toLowerCase().includes(q) || (i.folder || '').toLowerCase().includes(q));
}

export function listFolders() { return ['General', ...Array.from(new Set(listLibrary().map((i) => i.folder).filter(Boolean)))].filter((v, i, a) => a.indexOf(v) === i); }

/** Read a File into a data URL locally (no upload anywhere). */
export function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

async function requireLibraryUser() {
  if (!supabase || !supabaseConfigured()) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error) throw new Error(error.message);
  if (!data?.user) throw new Error('Authentication required. Sign in to use cloud Library storage.');
  return data.user;
}

function safeLibraryName(name) {
  return String(name || 'file').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'file';
}

/** List cloud Library items for the authenticated owner; local mode returns local items. */
export async function listLibraryItems() {
  const user = await requireLibraryUser();
  if (!user) return listLibrary();
  const { data, error } = await supabase.from('library_items')
    .select(LIBRARY_FIELDS)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return data || [];
}

/** Upload to a private bucket and record metadata. No public URL or client-supplied user_id. */
export async function uploadLibraryFile(file, { folder = 'General', kind } = {}) {
  const user = await requireLibraryUser();
  if (!user) throw new Error('Supabase is not configured; use local Library mode.');
  if (!file || !file.name || typeof file.size !== 'number') throw new Error('A valid file is required.');
  if (file.size <= 0) throw new Error('Empty files are not supported.');
  if (file.size > LIBRARY_MAX_BYTES) throw new Error('File too large (max 20 MB).');

  const id = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const path = `${user.id}/${id}-${safeLibraryName(file.name)}`;
  const { error: uploadError } = await supabase.storage.from(LIBRARY_BUCKET).upload(path, file, {
    contentType: file.type || 'application/octet-stream',
    upsert: false,
  });
  if (uploadError) throw new Error(uploadError.message || 'Library file upload failed.');

  const payload = {
    user_id: user.id,
    name: file.name,
    type: file.type || null,
    size: file.size,
    folder: String(folder || 'General').slice(0, 80),
    kind: kind || (String(file.type || '').startsWith('image/') ? 'image' : 'file'),
    storage_path: path,
  };
  const { data, error } = await supabase.from('library_items').insert(payload).select(LIBRARY_FIELDS).single();
  if (error || !data) throw new Error('File uploaded but Library metadata save failed: ' + (error?.message || 'no row returned'));
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('aether:library-changed'));
  return data;
}

/** Return a short-lived URL for a private cloud item; local data URLs remain local. */
export async function getLibraryFileUrl(item, expiresIn = 300) {
  if (item?.dataUrl) return item.dataUrl;
  if (!item?.storage_path) return null;
  const user = await requireLibraryUser();
  if (!user) throw new Error('Sign in to open a cloud Library file.');
  if (!item.storage_path.startsWith(user.id + '/')) throw new Error('Library file path is not owned by the signed-in user.');
  const { data, error } = await supabase.storage.from(LIBRARY_BUCKET).createSignedUrl(item.storage_path, expiresIn);
  if (error) throw new Error(error.message);
  return data?.signedUrl || null;
}

/** Delete an owned Library item and then remove its private object. */
export async function deleteLibraryFile(id) {
  const user = await requireLibraryUser();
  if (!user) { removeLibraryItem(id); return; }
  const { data: item, error: readError } = await supabase.from('library_items')
    .select('id,user_id,storage_path').eq('id', id).maybeSingle();
  if (readError || !item || item.user_id !== user.id) throw new Error('Library item not found / not owned.');
  const { error: deleteError } = await supabase.from('library_items').delete().eq('id', id).eq('user_id', user.id);
  if (deleteError) throw new Error(deleteError.message);
  const { error: storageError } = await supabase.storage.from(LIBRARY_BUCKET).remove([item.storage_path]);
  if (storageError) throw new Error('Library metadata deleted, but file cleanup failed: ' + storageError.message);
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('aether:library-changed'));
}
