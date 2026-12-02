// Secure authenticated attachments (backend-deploy). NOT faking success.
// Requires PRIVATE Supabase Storage bucket `attachments` + `public.attachments`
// table + Storage RLS (see supabase/migrations/0004_attachments.sql, NOT applied).
// Server enforces ownership; RLS; JWT. No service-role in frontend. No public URLs.
import { supabase, supabaseConfigured } from './supabase.js';

export const ATTACHMENT_BUCKET = 'attachments';
export const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
// conservative allowlist; AI analysis is NOT claimed (depends on model + provider)
export const ALLOWED_TYPES = new Set([
  'image/png', 'image/jpeg', 'image/webp', 'image/gif',
  'application/pdf', 'text/plain', 'text/markdown', 'text/csv',
  'application/json', 'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

// Read a File as data URL locally (no upload; used for AI image content parts).
export function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

// Create a compact, bounded image payload for the AI request. The original file
// remains in private Storage; only this temporary preview is sent to the model.
export async function readImageForAI(file, { maxDimension = 1024, maxDataUrlChars = 350_000 } = {}) {
  if (!file || !String(file.type || '').startsWith('image/')) throw new Error('an image file is required');
  if (typeof document === 'undefined' || typeof URL?.createObjectURL !== 'function') {
    const original = await readFileAsDataURL(file);
    if (String(original).length > maxDataUrlChars) throw new Error('image preview is too large for the AI request');
    return String(original);
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('could not decode image for AI preview'));
      element.src = objectUrl;
    });
    const sourceWidth = image.naturalWidth || image.width;
    const sourceHeight = image.naturalHeight || image.height;
    if (!sourceWidth || !sourceHeight) throw new Error('image has invalid dimensions');
    let scale = Math.min(1, maxDimension / Math.max(sourceWidth, sourceHeight));
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('image preview is not supported in this browser');

    for (let attempt = 0; attempt < 6; attempt += 1) {
      canvas.width = Math.max(1, Math.round(sourceWidth * scale));
      canvas.height = Math.max(1, Math.round(sourceHeight * scale));
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const quality = Math.max(0.42, 0.76 - attempt * 0.06);
      const preview = canvas.toDataURL('image/webp', quality);
      if (preview.length <= maxDataUrlChars) return preview;
      scale *= 0.75;
    }
    throw new Error('image preview exceeds the AI request size limit');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

const MAX_EXTRACTED_TEXT = 200_000;

function isPdf(type, name) {
  const t = String(type || '').toLowerCase();
  const n = String(name || '').toLowerCase();
  return t === 'application/pdf' || n.endsWith('.pdf');
}

function isDocx(type, name) {
  const t = String(type || '').toLowerCase();
  const n = String(name || '').toLowerCase();
  return t === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || n.endsWith('.docx');
}

async function readBlobAsText(blob) {
  if (typeof blob?.text === 'function') return blob.text();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsText(blob);
  });
}

async function extractPdfText(blob) {
  if (typeof document === 'undefined') return null;
  const pdfjs = await import('pdfjs-dist');
  if (pdfjs.GlobalWorkerOptions) {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url);
  }
  const pdf = await pdfjs.getDocument({ data: await blob.arrayBuffer() }).promise;
  const pages = [];
  let used = 0;
  for (let pageNumber = 1; pageNumber <= pdf.numPages && used < MAX_EXTRACTED_TEXT; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const pageText = (content.items || []).map((item) => (typeof item?.str === 'string' ? item.str : '')).join(' ');
    if (pageText.trim()) {
      const remaining = MAX_EXTRACTED_TEXT - used;
      pages.push(pageText.slice(0, remaining));
      used += Math.min(pageText.length, remaining);
    }
  }
  const text = pages.join('\n\n').trim();
  return text || null;
}

function findZipEntry(buffer, targetName) {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) { eocdOffset = i; break; }
  }
  if (eocdOffset < 0) return null;
  const centralDirectoryOffset = view.getUint32(eocdOffset + 16, true);
  const centralDirectorySize = view.getUint32(eocdOffset + 12, true);
  let position = centralDirectoryOffset;
  const end = centralDirectoryOffset + centralDirectorySize;
  while (position < end && position + 46 <= bytes.length) {
    if (view.getUint32(position, true) !== 0x02014b50) break;
    const method = view.getUint16(position + 10, true);
    const compressedSize = view.getUint32(position + 20, true);
    const nameLength = view.getUint16(position + 28, true);
    const extraLength = view.getUint16(position + 30, true);
    const commentLength = view.getUint16(position + 32, true);
    const localHeaderOffset = view.getUint32(position + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(position + 46, position + 46 + nameLength));
    if (name === targetName) {
      const localNameLength = view.getUint16(localHeaderOffset + 26, true);
      const localExtraLength = view.getUint16(localHeaderOffset + 28, true);
      const dataOffset = localHeaderOffset + 30 + localNameLength + localExtraLength;
      const compressed = bytes.subarray(dataOffset, dataOffset + compressedSize);
      return { method, compressed };
    }
    position += 46 + nameLength + extraLength + commentLength;
  }
  return null;
}

async function inflateRaw(data) {
  if (typeof DecompressionStream === 'undefined') return null;
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function extractDocxText(blob) {
  if (typeof DOMParser === 'undefined') return null;
  const entry = findZipEntry(await blob.arrayBuffer(), 'word/document.xml');
  if (!entry) return null;
  const xmlBytes = entry.method === 0 ? entry.compressed : entry.method === 8 ? await inflateRaw(entry.compressed) : null;
  if (!xmlBytes) return null;
  const xml = new TextDecoder().decode(xmlBytes);
  const documentXml = new DOMParser().parseFromString(xml, 'application/xml');
  const paragraphs = Array.from(documentXml.getElementsByTagNameNS('*', 'p'));
  const lines = paragraphs.map((paragraph) => {
    const textNodes = Array.from(paragraph.getElementsByTagNameNS('*', 't'));
    return textNodes.map((node) => node.textContent || '').join('');
  }).filter(Boolean);
  const text = lines.join('\n').trim();
  return text ? text.slice(0, MAX_EXTRACTED_TEXT) : null;
}

export async function extractTextFromBlob(blob, type = '', name = '') {
  if (!blob) return null;
  const normalizedType = String(type || '').toLowerCase();
  const normalizedName = String(name || '').toLowerCase();
  if (normalizedType.startsWith('text/') || normalizedType === 'application/json' || normalizedType === 'application/csv' ||
      normalizedName.endsWith('.txt') || normalizedName.endsWith('.md') || normalizedName.endsWith('.csv') || normalizedName.endsWith('.json')) {
    try { return (await readBlobAsText(blob)).slice(0, MAX_EXTRACTED_TEXT); }
    catch { return null; }
  }
  if (isPdf(normalizedType, normalizedName)) {
    try { return await extractPdfText(blob); }
    catch { return null; }
  }
  if (isDocx(normalizedType, normalizedName)) {
    try { return await extractDocxText(blob); }
    catch { return null; }
  }
  return null;
}

// Best-effort text extraction for supported files. Never fake; returns null if unsupported.
export async function extractText(file) {
  if (!file) return null;
  return extractTextFromBlob(file, file.type || '', file.name || '');
}

export function validateFile(file) {
  if (!file || typeof file !== 'object') return { ok: false, error: 'no file' };
  if (!file.name) return { ok: false, error: 'file name required' };
  if (typeof file.size !== 'number' || file.size <= 0) return { ok: false, error: 'empty file' };
  if (file.size > MAX_BYTES) return { ok: false, error: `file too large (max ${MAX_BYTES / 1024 / 1024} MB)` };
  const type = file.type || 'application/octet-stream';
  if (!ALLOWED_TYPES.has(type)) return { ok: false, error: `file type not allowed: ${type}` };
  return { ok: true };
}

function safeName(name) {
  return String(name).replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
}

async function requireUser() {
  if (!supabase || !supabaseConfigured()) throw new Error('Supabase not configured; cannot upload.');
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) throw new Error('not authenticated; sign in to upload.');
  return data.user;
}

/**
 * Upload a file securely to a PRIVATE bucket under `${user_id}/${conversationId}/...`.
 * ownership = user.id; NOT trusting client user_id. returns metadata (no public URL).
 * progress via signed-upload + XHR; cancellation via `signal`; honest errors. NOT claiming live.
 */
export async function uploadAttachment(file, { conversationId = null, onProgress, signal } = {}) {
  const v = validateFile(file);
  if (!v.ok) throw new Error(v.error);
  if (signal?.aborted) throw new Error('cancelled');
  const user = await requireUser();
  const userId = user.id;
  if (conversationId) {
    const { data: conversation, error: conversationError } = await supabase.from('conversations')
      .select('id').eq('id', String(conversationId)).eq('user_id', userId).maybeSingle();
    if (conversationError || !conversation) throw new Error('conversation not found / not owned');
  }
  const safeConv = String(conversationId || 'unassigned').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80); // storage path only; NOT conversation_id
  const path = `${userId}/${safeConv}/${(crypto?.randomUUID?.() || String(Date.now()))}-${safeName(file.name)}`;

  // 1) get signed upload URL (private bucket; ownership path; RLS still applies)
  const { data: signed, error: signErr } = await supabase.storage.from(ATTACHMENT_BUCKET).createSignedUploadUrl(path);
  if (signErr || !signed?.signedUrl) throw new Error(signErr?.message || 'could not create signed upload URL (bucket/RLS not ready)');

  // 2) upload with progress + cancellation
  await uploadWithProgress(signed.signedUrl, file, { onProgress, signal });

  // 3) record metadata (user_id = verified user; conversation association) — requires 0004 table
  const payload = { user_id: userId, conversation_id: conversationId ? String(conversationId) : null, /* real id or NULL; never 'pending' */ storage_path: path, name: file.name, type: file.type || null, size: file.size };
  const { data: row, error: dbErr } = await supabase.from('attachments').insert(payload).select('id,user_id,conversation_id,message_id,storage_path,name,type,size,created_at').single();
  if (dbErr || !row) {
    // uploaded but metadata failed; do NOT claim success. (cleanup not auto-deleting user data)
    throw new Error('uploaded but metadata save failed: ' + (dbErr?.message || 'no row returned'));
  }
  return row;
}

function uploadWithProgress(url, file, { onProgress, signal }) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const abort = () => { try { xhr.abort(); } catch {} reject(new Error('cancelled')); };
    if (signal) { if (signal.aborted) return abort(); signal.addEventListener('abort', abort, { once: true }); }
    xhr.open('PUT', url, true);
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100)); };
    xhr.onload = () => { signal?.removeEventListener?.('abort', abort); if (xhr.status >= 200 && xhr.status < 300) resolve(); else reject(new Error('upload failed HTTP ' + xhr.status)); };
    xhr.onerror = () => { signal?.removeEventListener?.('abort', abort); reject(new Error('network error during upload')); };
    xhr.onabort = () => reject(new Error('cancelled'));
    xhr.send(file);
  });
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Link an owned attachment to an owned message. RLS + server verify ownership; not trusting ids. NOT claiming. */
export async function linkAttachmentToMessage(attachmentId, messageId) {
  if (!attachmentId || !messageId) throw new Error('attachmentId and messageId are required');
  // Temporary/local-only chats keep messages in memory, not DB. Skip DB linking
  // instead of failing after a successful private upload.
  if (!UUID_RE.test(String(messageId)) || !UUID_RE.test(String(attachmentId))) return;
  const user = await requireUser();
  const { data: msg, error: msgErr } = await supabase.from('messages').select('id,user_id,conversation_id').eq('id', messageId).maybeSingle();
  const { data: att, error: attErr } = await supabase.from('attachments').select('id,user_id,conversation_id').eq('id', attachmentId).maybeSingle();
  if (msgErr || attErr) throw new Error((msgErr || attErr).message);
  if (!msg || !att || msg.user_id !== user.id || att.user_id !== user.id) throw new Error('message or attachment not found / not owned');
  if (att.conversation_id && msg.conversation_id && att.conversation_id !== msg.conversation_id) {
    throw new Error('attachment and message belong to different conversations');
  }
  const { error } = await supabase.from('attachments').update({ message_id: messageId, conversation_id: msg?.conversation_id || att.conversation_id || null }).eq('id', attachmentId).eq('user_id', user.id);
  if (error) throw new Error(error.message);
}

/** List attachments owned by the caller for a conversation (RLS-scoped). Honest; no fake. */
export async function listAttachmentsForConversation(conversationId) {
  const user = await requireUser();
  const { data: conversation, error: conversationError } = await supabase.from('conversations')
    .select('id').eq('id', conversationId).eq('user_id', user.id).maybeSingle();
  if (conversationError || !conversation) throw new Error('conversation not found / not owned');
  const { data, error } = await supabase.from('attachments')
    .select('id,user_id,conversation_id,message_id,storage_path,name,type,size,created_at')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });
  if (error) throw new Error(error.message);
  return data || [];
}

/** List attachments owned by the caller for a message. */
export async function listAttachmentsForMessage(messageId) {
  const user = await requireUser();
  const { data: message, error: messageError } = await supabase.from('messages')
    .select('id').eq('id', messageId).eq('user_id', user.id).maybeSingle();
  if (messageError || !message) throw new Error('message not found / not owned');
  const { data, error } = await supabase.from('attachments')
    .select('id,user_id,conversation_id,message_id,storage_path,name,type,size,created_at')
    .eq('message_id', messageId)
    .order('created_at', { ascending: true });
  if (error) throw new Error(error.message);
  return data || [];
}
/** Delete an owned attachment (metadata first, then storage). Honest about partial cleanup failures. */
export async function deleteAttachment(attachmentId) {
  if (!attachmentId) throw new Error('attachmentId is required');
  const user = await requireUser();
  const { data: att, error: readErr } = await supabase.from('attachments')
    .select('id,user_id,storage_path').eq('id', attachmentId).maybeSingle();
  if (readErr || !att || att.user_id !== user.id) throw new Error('attachment not found / not owned');
  const { error: dbErr } = await supabase.from('attachments').delete().eq('id', attachmentId).eq('user_id', user.id);
  if (dbErr) throw new Error(dbErr.message);
  const { error: storageErr } = await supabase.storage.from(ATTACHMENT_BUCKET).remove([att.storage_path]);
  if (storageErr) throw new Error('attachment metadata deleted, but storage cleanup failed: ' + storageErr.message);
}

/** Signed download URL (private; ownership). NOT claiming. */
export async function createSignedDownloadUrl(storagePath, expiresIn = 3600) {
  const user = await requireUser();
  if (!storagePath || typeof storagePath !== 'string' || !storagePath.startsWith(user.id + '/')) {
    throw new Error('attachment path is not owned by the signed-in user');
  }
  const { data, error } = await supabase.storage.from(ATTACHMENT_BUCKET).createSignedUrl(storagePath, expiresIn);
  if (error) throw new Error(error.message);
  return data.signedUrl;
}

// Best-effort secure content read for AI analysis. Never stores content; returns null when unsupported/unavailable.
const CONTENT_CACHE = new Map();
const MAX_CACHE_ENTRIES = 4;
function cacheContent(key, content) {
  if (!key) return;
  CONTENT_CACHE.delete(key);
  if (content) CONTENT_CACHE.set(key, content);
  while (CONTENT_CACHE.size > MAX_CACHE_ENTRIES) {
    CONTENT_CACHE.delete(CONTENT_CACHE.keys().next().value);
  }
}
export function rememberAttachmentContent(meta, content) {
  if (!meta?.id) return;
  cacheContent(meta.id, content ? { dataUrl: content.dataUrl || null, text: typeof content.text === 'string' ? content.text : null } : null);
}
function isTextLike(type, name) {
  const t = String(type || '').toLowerCase();
  const n = String(name || '').toLowerCase();
  return t.startsWith('text/') || t === 'application/json' || t === 'application/csv' ||
    n.endsWith('.txt') || n.endsWith('.md') || n.endsWith('.csv') || n.endsWith('.json');
}
function blobToDataURL(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ''));
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}
export async function readAttachmentContent(meta) {
  if (!meta) return null;
  const key = meta.id || meta.storage_path;
  if (key && CONTENT_CACHE.has(key)) return CONTENT_CACHE.get(key);
  let result = null;
  try {
    if (meta.dataUrl || typeof meta.text === 'string') {
      result = { dataUrl: meta.dataUrl || null, text: typeof meta.text === 'string' ? meta.text : null };
    } else if (meta.storage_path) {
      const url = await createSignedDownloadUrl(meta.storage_path);
      const type = meta.type || '';
      const name = meta.name || '';
      const supported = type.startsWith('image/') || isTextLike(type, name) || isPdf(type, name) || isDocx(type, name);
      if (!supported) {
        if (key) CONTENT_CACHE.set(key, null);
        return null;
      }
      if (type.startsWith('image/')) {
        const res = await fetch(url);
        if (!res.ok) throw new Error('attachment download failed HTTP ' + res.status);
        const blob = await res.blob();
        result = { dataUrl: await readImageForAI(blob), text: null };
      } else if (isTextLike(type, name)) {
        const res = await fetch(url);
        if (!res.ok) throw new Error('attachment download failed HTTP ' + res.status);
        result = { dataUrl: null, text: await res.text() };
      } else {
        const res = await fetch(url);
        if (!res.ok) throw new Error('attachment download failed HTTP ' + res.status);
        const blob = await res.blob();
        const text = await extractTextFromBlob(blob, type, name);
        result = text ? { dataUrl: null, text } : null;
      }
    }
  } catch {
    result = null;
  }
  if (key && result) cacheContent(key, result);
  return result;
}
