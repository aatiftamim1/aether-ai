import { loadJSON, saveJSON, uid } from './storage.js';
import { supabase, supabaseConfigured } from './supabase.js';

const KEY = 'projects';
function localProjects() { return loadJSON(KEY, []); }
function saveLocal(items) { saveJSON(KEY, items); }

async function currentUser() {
  if (!supabase || !supabaseConfigured()) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error) throw new Error(error.message);
  return data.user || null;
}

function fromRow(row, files = []) {
  return {
    id: row.id, name: row.name, instructions: row.instructions || '',
    notes: row.notes || '', files, conversations: [], memory: [],
    createdAt: row.created_at, updatedAt: row.updated_at,
  };
}

export async function listProjects() {
  const user = await currentUser();
  if (user) {
    const [{ data: rows, error }, { data: files, error: filesError }] = await Promise.all([
      supabase.from('projects').select('id,name,instructions,notes,created_at,updated_at').order('updated_at', { ascending: false }),
      supabase.from('project_files').select('id,project_id,name,type,size,created_at').order('created_at', { ascending: false }),
    ]);
    if (error) throw new Error(error.message);
    if (filesError) throw new Error(filesError.message);
    const byProject = new Map();
    for (const file of files || []) {
      const group = byProject.get(file.project_id) || [];
      group.push({ id: file.id, name: file.name, type: file.type, size: file.size, addedAt: file.created_at });
      byProject.set(file.project_id, group);
    }
    return (rows || []).map((row) => fromRow(row, byProject.get(row.id) || []));
  }
  return localProjects();
}

export async function getProject(id) {
  const projects = await listProjects();
  return projects.find((project) => project.id === id) || null;
}

export async function createProject({ name = 'New Project', instructions = '', notes = '' } = {}) {
  const user = await currentUser();
  if (user) {
    const { data, error } = await supabase.from('projects').insert({
      user_id: user.id, name, instructions, notes,
    }).select('id,name,instructions,notes,created_at,updated_at').single();
    if (error) throw new Error(error.message);
    return fromRow(data);
  }
  const project = { id: uid('proj'), name, instructions, notes, files: [], conversations: [], memory: [], createdAt: Date.now(), updatedAt: Date.now() };
  saveLocal([project, ...localProjects()]);
  return project;
}

export async function updateProject(id, patch) {
  const user = await currentUser();
  if (user) {
    const values = {};
    if (patch.name !== undefined) values.name = patch.name;
    if (patch.instructions !== undefined) values.instructions = patch.instructions;
    if (patch.notes !== undefined) values.notes = patch.notes;
    if (Object.keys(values).length) {
      const { error } = await supabase.from('projects').update(values).eq('id', id);
      if (error) throw new Error(error.message);
    }
    return getProject(id);
  }
  const all = localProjects();
  const index = all.findIndex((project) => project.id === id);
  if (index < 0) return null;
  all[index] = { ...all[index], ...patch, updatedAt: Date.now() };
  saveLocal(all);
  return all[index];
}

export async function renameProject(id, name) { return updateProject(id, { name }); }
export async function setInstructions(id, instructions) { return updateProject(id, { instructions }); }
export async function setNotes(id, notes) { return updateProject(id, { notes }); }

export async function duplicateProject(id) {
  const project = await getProject(id);
  if (!project) return null;
  return createProject({ name: project.name + ' (copy)', instructions: project.instructions, notes: project.notes });
}

export async function deleteProject(id) {
  const user = await currentUser();
  if (user) {
    const { error } = await supabase.from('projects').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }
  saveLocal(localProjects().filter((project) => project.id !== id));
}

export async function addProjectFile(id, file) {
  const user = await currentUser();
  if (user) {
    const { data, error } = await supabase.from('project_files').insert({
      project_id: id, user_id: user.id, name: file.name, type: file.type || null, size: file.size || 0,
    }).select('id,project_id,name,type,size,created_at').single();
    if (error) throw new Error(error.message);
    return { id: data.id, name: data.name, type: data.type, size: data.size, addedAt: data.created_at };
  }
  const project = await getProject(id);
  if (!project) return null;
  const files = [...(project.files || []), { id: uid('file'), ...file, addedAt: Date.now() }];
  return updateProject(id, { files });
}

export async function removeProjectFile(id, fileId) {
  const user = await currentUser();
  if (user) {
    const { error } = await supabase.from('project_files').delete().eq('id', fileId).eq('project_id', id);
    if (error) throw new Error(error.message);
    return getProject(id);
  }
  const project = await getProject(id);
  if (!project) return null;
  return updateProject(id, { files: (project.files || []).filter((file) => file.id !== fileId) });
}
