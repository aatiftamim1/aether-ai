import { loadJSON, saveJSON, uid } from './storage.js';
import { MODELS } from '../data/navigation.js';

// AI Agent Builder service (Project 2). Local-first; Project 3 adds server DB.
const KEY = 'agents';

export const VOICES = ['Alloy', 'Echo', 'Nova', 'Onyx', 'Shimmer', 'Fable'];
export const AGENT_TOOLS = ['web_search', 'image_gen', 'code', 'read_file', 'memory', 'calculator', 'voice'];
export const AGENT_MODELS = MODELS;

export function listAgents() { return loadJSON(KEY, []); }
export function getAgent(id) { return listAgents().find((a) => a.id === id) || null; }
export function getDefaultAgent() { return listAgents().find((a) => a.isDefault) || null; }

export function createAgent({
  name = 'New Agent', avatar = '✦', personality = '', instructions = '',
  model = AGENT_MODELS[0], voice = VOICES[0], memoryEnabled = true, tools = [], isDefault = false,
} = {}) {
  const agent = { id: uid('agent'), name, avatar, personality, instructions, model, voice, memoryEnabled, tools, isDefault, createdAt: Date.now(), updatedAt: Date.now() };
  let all = listAgents();
  if (isDefault) all = all.map((a) => ({ ...a, isDefault: false }));
  if (all.length === 0) agent.isDefault = true;
  saveJSON(KEY, [agent, ...all]);
  return agent;
}

export function updateAgent(id, patch) {
  let all = listAgents();
  const i = all.findIndex((a) => a.id === id);
  if (i === -1) return null;
  if (patch.isDefault) all = all.map((a) => ({ ...a, isDefault: false }));
  all[i] = { ...all[i], ...patch, updatedAt: Date.now() };
  saveJSON(KEY, all); return all[i];
}

export function duplicateAgent(id) {
  const a = getAgent(id); if (!a) return null;
  return createAgent({ ...a, id: undefined, name: a.name + ' (copy)', isDefault: false, createdAt: undefined, updatedAt: undefined });
}

export function deleteAgent(id) {
  const all = listAgents().filter((a) => a.id !== id);
  if (all.length && !all.some((a) => a.isDefault)) all[0].isDefault = true;
  saveJSON(KEY, all);
}

export function setDefaultAgent(id) { return updateAgent(id, { isDefault: true }); }
