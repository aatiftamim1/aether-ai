import { loadJSON, saveJSON, uid } from './storage.js';
import { supabase, supabaseConfigured } from './supabase.js';
import { MODELS } from '../data/navigation.js';

const KEY = 'agents';
export const VOICES = ['Alloy', 'Echo', 'Nova', 'Onyx', 'Shimmer', 'Fable'];
export const AGENT_TOOLS = ['web_search', 'image_gen', 'create_project', 'read_file', 'memory', 'calculator'];
export const AGENT_MODELS = MODELS;

function localAgents() { return loadJSON(KEY, []); }
function saveLocal(items) { saveJSON(KEY, items); }

async function currentUser() {
  if (!supabase || !supabaseConfigured()) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error) throw new Error(error.message);
  return data.user || null;
}

function fromRow(row) {
  return {
    id: row.id, name: row.name, avatar: row.avatar || '✦',
    personality: row.personality || '', instructions: row.instructions || '',
    model: row.model || AGENT_MODELS[0], voice: row.voice || VOICES[0],
    memoryEnabled: row.memory_enabled !== false, tools: row.tools || [],
    isDefault: !!row.is_default, createdAt: row.created_at, updatedAt: row.updated_at,
  };
}

export async function listAgents() {
  const user = await currentUser();
  if (user) {
    const { data, error } = await supabase.from('agents')
      .select('id,name,avatar,personality,instructions,model,voice,memory_enabled,tools,is_default,created_at,updated_at')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []).map(fromRow);
  }
  return localAgents();
}

export async function getAgent(id) {
  const user = await currentUser();
  if (user) {
    const { data, error } = await supabase.from('agents')
      .select('id,name,avatar,personality,instructions,model,voice,memory_enabled,tools,is_default,created_at,updated_at')
      .eq('id', id).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? fromRow(data) : null;
  }
  return localAgents().find((agent) => agent.id === id) || null;
}

export async function getDefaultAgent() {
  const agents = await listAgents();
  return agents.find((agent) => agent.isDefault) || null;
}

export async function createAgent({
  name = 'New Agent', avatar = '✦', personality = '', instructions = '',
  model = AGENT_MODELS[0], voice = VOICES[0], memoryEnabled = true, tools = [], isDefault = false,
} = {}) {
  const user = await currentUser();
  const existing = await listAgents();
  const makeDefault = isDefault || existing.length === 0;
  if (user) {
    if (makeDefault) {
      const { error: clearError } = await supabase.from('agents').update({ is_default: false }).eq('user_id', user.id);
      if (clearError) throw new Error(clearError.message);
    }
    const { data, error } = await supabase.from('agents').insert({
      user_id: user.id, name, avatar, personality, instructions, model, voice,
      memory_enabled: memoryEnabled, tools, is_default: makeDefault,
    }).select('id,name,avatar,personality,instructions,model,voice,memory_enabled,tools,is_default,created_at,updated_at').single();
    if (error) throw new Error(error.message);
    return fromRow(data);
  }
  let all = localAgents();
  const agent = { id: uid('agent'), name, avatar, personality, instructions, model, voice, memoryEnabled, tools, isDefault: makeDefault, createdAt: Date.now(), updatedAt: Date.now() };
  if (makeDefault) all = all.map((item) => ({ ...item, isDefault: false }));
  saveLocal([agent, ...all]);
  return agent;
}

export async function updateAgent(id, patch) {
  const user = await currentUser();
  if (user) {
    if (patch.isDefault) {
      const { error: clearError } = await supabase.from('agents').update({ is_default: false }).eq('user_id', user.id);
      if (clearError) throw new Error(clearError.message);
    }
    const values = {};
    if (patch.name !== undefined) values.name = patch.name;
    if (patch.avatar !== undefined) values.avatar = patch.avatar;
    if (patch.personality !== undefined) values.personality = patch.personality;
    if (patch.instructions !== undefined) values.instructions = patch.instructions;
    if (patch.model !== undefined) values.model = patch.model;
    if (patch.voice !== undefined) values.voice = patch.voice;
    if (patch.memoryEnabled !== undefined) values.memory_enabled = patch.memoryEnabled;
    if (patch.tools !== undefined) values.tools = patch.tools;
    if (patch.isDefault !== undefined) values.is_default = patch.isDefault;
    const { error } = await supabase.from('agents').update(values).eq('id', id);
    if (error) throw new Error(error.message);
    return getAgent(id);
  }
  let all = localAgents();
  const index = all.findIndex((agent) => agent.id === id);
  if (index < 0) return null;
  if (patch.isDefault) all = all.map((agent) => ({ ...agent, isDefault: false }));
  all[index] = { ...all[index], ...patch, updatedAt: Date.now() };
  saveLocal(all);
  return all[index];
}

export async function duplicateAgent(id) {
  const agent = await getAgent(id);
  if (!agent) return null;
  return createAgent({ ...agent, id: undefined, name: agent.name + ' (copy)', isDefault: false, createdAt: undefined, updatedAt: undefined });
}

export async function deleteAgent(id) {
  const user = await currentUser();
  if (user) {
    const { error } = await supabase.from('agents').delete().eq('id', id);
    if (error) throw new Error(error.message);
    const remaining = await listAgents();
    if (remaining.length && !remaining.some((agent) => agent.isDefault)) await setDefaultAgent(remaining[0].id);
    return;
  }
  const all = localAgents().filter((agent) => agent.id !== id);
  if (all.length && !all.some((agent) => agent.isDefault)) all[0].isDefault = true;
  saveLocal(all);
}

export async function setDefaultAgent(id) {
  return updateAgent(id, { isDefault: true });
}
