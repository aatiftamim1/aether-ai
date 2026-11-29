import { loadJSON, saveJSON, uid } from './storage.js';
import { supabase, supabaseConfigured } from './supabase.js';

const KEY = 'projects';
export const PROJECT_FILE_BUCKET = 'project-files';
export const PROJECT_FILE_MAX_BYTES = 20 * 1024 * 1024;
function localProjects() { return loadJSON(KEY, []); }
function saveLocal(items) { saveJSON(KEY, items); }

async function currentUser() {
  if (!supabase || !supabaseConfigured()) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error) throw new Error(error.message);
  if (!data?.user) throw new Error('Authentication required. Sign in to use cloud Projects.');
  return data.user;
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
      supabase.from('project_files').select('id,project_id,name,type,size,storage_path,created_at').order('created_at', { ascending: false }),
    ]);
    if (error) throw new Error(error.message);
    if (filesError) throw new Error(filesError.message);
    const byProject = new Map();
    for (const file of files || []) {
      const group = byProject.get(file.project_id) || [];
      group.push({ id: file.id, name: file.name, type: file.type, size: file.size, storagePath: file.storage_path || null, addedAt: file.created_at });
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
    const { data: files, error: filesError } = await supabase.from('project_files')
      .select('storage_path').eq('project_id', id);
    if (filesError) throw new Error(filesError.message);
    const paths = (files || []).map((file) => file.storage_path).filter(Boolean);
    if (paths.length) {
      const { error: storageError } = await supabase.storage.from(PROJECT_FILE_BUCKET).remove(paths);
      if (storageError) throw new Error('Project files could not be removed; project was preserved: ' + storageError.message);
    }
    const { error } = await supabase.from('projects').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }
  saveLocal(localProjects().filter((project) => project.id !== id));
}

function safeProjectFileName(name) {
  return String(name || 'file').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'file';
}

export async function addProjectFile(id, file) {
  const user = await currentUser();
  if (user) {
    if (!file || !file.name || typeof file.size !== 'number') throw new Error('A valid project file is required.');
    if (file.size <= 0) throw new Error('Empty project files are not supported.');
    if (file.size > PROJECT_FILE_MAX_BYTES) throw new Error('Project file too large (max 20 MB).');

    const { data: project, error: projectError } = await supabase.from('projects')
      .select('id').eq('id', id).maybeSingle();
    if (projectError || !project) throw new Error(projectError?.message || 'Project not found / not owned.');

    const fileId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const storagePath = `${user.id}/${id}/${fileId}-${safeProjectFileName(file.name)}`;
    const { error: uploadError } = await supabase.storage.from(PROJECT_FILE_BUCKET).upload(storagePath, file, {
      contentType: file.type || 'application/octet-stream',
      upsert: false,
    });
    if (uploadError) throw new Error(uploadError.message || 'Project file upload failed.');

    const { data, error } = await supabase.from('project_files').insert({
      project_id: id, user_id: user.id, name: file.name, type: file.type || null,
      size: file.size, storage_path: storagePath,
    }).select('id,project_id,name,type,size,storage_path,created_at').single();
    if (error || !data) throw new Error('File uploaded but project metadata save failed: ' + (error?.message || 'no row returned'));
    return { id: data.id, name: data.name, type: data.type, size: data.size, storagePath: data.storage_path, addedAt: data.created_at };
  }
  const project = await getProject(id);
  if (!project) return null;
  const metadata = { name: file.name, type: file.type || null, size: file.size || 0 };
  const files = [...(project.files || []), { id: uid('file'), ...metadata, addedAt: Date.now() }];
  return updateProject(id, { files });
}

export async function getProjectFileUrl(projectId, fileId, expiresIn = 300) {
  const user = await currentUser();
  if (!user) {
    const project = await getProject(projectId);
    return project?.files?.find((file) => file.id === fileId)?.dataUrl || null;
  }
  const { data: file, error } = await supabase.from('project_files')
    .select('id,user_id,project_id,storage_path')
    .eq('id', fileId).eq('project_id', projectId).maybeSingle();
  if (error || !file || file.user_id !== user.id) throw new Error('Project file not found / not owned.');
  if (!file.storage_path) return null;
  if (!file.storage_path.startsWith(user.id + '/')) throw new Error('Project file path is not owned by the signed-in user.');
  const { data, error: signedError } = await supabase.storage.from(PROJECT_FILE_BUCKET).createSignedUrl(file.storage_path, expiresIn);
  if (signedError) throw new Error(signedError.message);
  return data?.signedUrl || null;
}

export async function removeProjectFile(id, fileId) {
  const user = await currentUser();
  if (user) {
    const { data: file, error: readError } = await supabase.from('project_files')
      .select('id,user_id,project_id,storage_path')
      .eq('id', fileId).eq('project_id', id).maybeSingle();
    if (readError || !file || file.user_id !== user.id) throw new Error('Project file not found / not owned.');
    if (file.storage_path) {
      const { error: storageError } = await supabase.storage.from(PROJECT_FILE_BUCKET).remove([file.storage_path]);
      if (storageError) throw new Error('Project file could not be removed; metadata was preserved: ' + storageError.message);
    }
    const { error } = await supabase.from('project_files').delete().eq('id', fileId).eq('project_id', id).eq('user_id', user.id);
    if (error) throw new Error(error.message);
    return getProject(id);
  }
  const project = await getProject(id);
  if (!project) return null;
  return updateProject(id, { files: (project.files || []).filter((file) => file.id !== fileId) });
}
