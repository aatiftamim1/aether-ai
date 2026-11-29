import { loadJSON, saveJSON, uid } from './storage.js';

// Library module (Project 2 §9). Local-first uploads (no backend); Project 3 storage.
const KEY = 'library';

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
