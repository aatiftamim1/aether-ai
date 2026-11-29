import { loadJSON, saveJSON, uid } from './storage.js';

// Projects module (Project 2 §4). Local-first; Project 3 adds server DB.
const KEY = 'projects';

export function listProjects() { return loadJSON(KEY, []); }
export function getProject(id) { return listProjects().find((p) => p.id === id) || null; }

export function createProject({ name = 'New Project', instructions = '', notes = '' } = {}) {
  const p = { id: uid('proj'), name, instructions, notes, files: [], conversations: [], memory: [], createdAt: Date.now(), updatedAt: Date.now() };
  saveJSON(KEY, [p, ...listProjects()]); return p;
}

export function updateProject(id, patch) {
  const all = listProjects(); const i = all.findIndex((p) => p.id === id);
  if (i === -1) return null;
  all[i] = { ...all[i], ...patch, updatedAt: Date.now() }; saveJSON(KEY, all); return all[i];
}

export function renameProject(id, name) { return updateProject(id, { name }); }
export function setInstructions(id, instructions) { return updateProject(id, { instructions }); }
export function setNotes(id, notes) { return updateProject(id, { notes }); }
export function duplicateProject(id) { const p = getProject(id); if (!p) return null; return createProject({ name: p.name + ' (copy)', instructions: p.instructions, notes: p.notes }); }
export function deleteProject(id) { saveJSON(KEY, listProjects().filter((p) => p.id !== id)); }

export function addProjectFile(id, file) {
  const p = getProject(id); if (!p) return null;
  return updateProject(id, { files: [...(p.files || []), { id: uid('file'), ...file, addedAt: Date.now() }] });
}
export function removeProjectFile(id, fileId) { const p = getProject(id); if (!p) return null; return updateProject(id, { files: (p.files || []).filter((f) => f.id !== fileId) }); }
