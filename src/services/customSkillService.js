// Custom skills: user-created guidance stored per account in Supabase
// (migration 0012) with an explicit browser-local fallback. The fallback is
// never silent: listCustomSkills() reports the active mode and the reason so
// the UI can show the real storage state.
//
// Every write is validated and passed through the same prompt-injection /
// destructive-instruction scanner used by the built-in skill loader.

import { loadJSON, saveJSON, uid } from './storage.js';
import { supabase, supabaseConfigured } from './supabase.js';
import { scanSkillContent } from './skillSafety.js';
import { setCustomSkills } from './skillService.js';

const LOCAL_KEY = 'custom_skills';
const TABLE = 'custom_skills';
const FIELDS = 'id,user_id,name,description,content,enabled,created_at,updated_at';

export const MAX_SKILL_NAME_CHARS = 60;
export const MAX_SKILL_DESCRIPTION_CHARS = 240;
export const MAX_SKILL_CONTENT_CHARS = 6000;
export const MAX_CUSTOM_SKILLS = 20;

// null = not probed yet, true = table reachable, false = migration missing.
let cloudReady = null;

export function resetCustomSkillsCloudCache() {
  cloudReady = null;
}

function missingTable(error) {
  if (!error) return false;
  const message = String(error.message || '');
  return (
    error.code === '42P01' ||
    /relation .* does not exist|undefined table|could not find the table|schema cache/i.test(message)
  );
}

async function probeCloudTable() {
  if (cloudReady !== null) return cloudReady;
  const { error } = await supabase.from(TABLE).select('id').limit(1);
  if (missingTable(error)) {
    cloudReady = false;
  } else {
    // RLS may legitimately return zero rows for a signed-in user; that still
    // means the table and policy exist.
    cloudReady = true;
  }
  return cloudReady;
}

/**
 * Decide where custom skills live for the current session.
 * mode: 'cloud' | 'local'
 * reason: 'cloud' | 'signed-out' | 'supabase-disabled' | 'migration-missing'
 */
async function resolveStore() {
  if (!supabase || !supabaseConfigured()) {
    return { mode: 'local', reason: 'supabase-disabled', user: null };
  }
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) {
    return { mode: 'local', reason: 'signed-out', user: null };
  }
  if (!(await probeCloudTable())) {
    return { mode: 'local', reason: 'migration-missing', user: data.user };
  }
  return { mode: 'cloud', reason: 'cloud', user: data.user };
}

function localSkills() {
  const items = loadJSON(LOCAL_KEY, []);
  return Array.isArray(items) ? items.filter((item) => item && item.id) : [];
}

function cleanText(value, label, max, { multiline = true } = {}) {
  const text = String(value ?? '').replace(/\r\n/g, '\n').trim();
  if (!text) throw new Error(`${label} is required.`);
  if (text.length > max) throw new Error(`${label} is too long (max ${max} characters).`);
  if (!multiline && /\n/.test(text)) throw new Error(`${label} must be a single line.`);
  return text;
}

function assertSafe(name, description, content) {
  const verdict = scanSkillContent(`${name}\n${description}\n${content}`);
  if (verdict.safe) return;
  const labels = verdict.reasons.map((reason) => reason.label || reason.id).join('; ');
  throw new Error(`Skill blocked by the safety scanner: ${labels || 'unsafe instruction'}.`);
}

function normalizeSkillInput({ name, description, content, enabled } = {}) {
  const cleanName = cleanText(name, 'Skill name', MAX_SKILL_NAME_CHARS, { multiline: false });
  const cleanDescription = cleanText(description, 'Description', MAX_SKILL_DESCRIPTION_CHARS);
  const cleanContent = cleanText(content, 'Skill instructions', MAX_SKILL_CONTENT_CHARS);
  assertSafe(cleanName, cleanDescription, cleanContent);
  return {
    name: cleanName,
    description: cleanDescription,
    content: cleanContent,
    enabled: enabled === undefined ? true : Boolean(enabled),
  };
}

function now() {
  return new Date().toISOString();
}

function assertCapacity(mode, items, ignoreId) {
  const count = items.filter((item) => item.id !== ignoreId).length;
  if (count >= MAX_CUSTOM_SKILLS) {
    throw new Error(`Custom skill limit reached (${MAX_CUSTOM_SKILLS}). Delete one to add another.`);
  }
  return mode;
}

/**
 * List the signed-in user's custom skills, or the browser-local set when cloud
 * storage is not available. Always refreshes the in-memory selection cache used
 * by the chat so edits apply to the next message without a reload.
 */
export async function listCustomSkills() {
  const store = await resolveStore();
  if (store.mode === 'cloud') {
    const { data, error } = await supabase.from(TABLE)
      .select(FIELDS)
      .eq('user_id', store.user.id)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    const items = data || [];
    setCustomSkills(items);
    return { items, mode: 'cloud', reason: 'cloud' };
  }
  const items = localSkills().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  setCustomSkills(items.filter((item) => item.enabled !== false));
  return { items, mode: 'local', reason: store.reason };
}

export async function createCustomSkill(input) {
  const clean = normalizeSkillInput(input);
  const store = await resolveStore();
  if (store.mode === 'cloud') {
    const { data: existing, error: readError } = await supabase.from(TABLE)
      .select('id').eq('user_id', store.user.id).limit(MAX_CUSTOM_SKILLS);
    if (readError) throw new Error(readError.message);
    assertCapacity('cloud', existing || []);
    const { data, error } = await supabase.from(TABLE)
      .insert({ user_id: store.user.id, ...clean })
      .select(FIELDS).single();
    if (error || !data) throw new Error(error?.message || 'Skill could not be saved.');
    await refreshCustomSkills();
    return data;
  }
  const items = localSkills();
  assertCapacity('local', items);
  const item = { id: uid('skill'), ...clean, created_at: now(), updated_at: now() };
  if (!saveJSON(LOCAL_KEY, [item, ...items])) throw new Error('Local storage is full; the skill was not saved.');
  await refreshCustomSkills();
  return item;
}

export async function updateCustomSkill(id, patch = {}) {
  if (!id) throw new Error('Skill id is required.');
  const store = await resolveStore();
  const fields = {};
  if (patch.name !== undefined) fields.name = cleanText(patch.name, 'Skill name', MAX_SKILL_NAME_CHARS, { multiline: false });
  if (patch.description !== undefined) fields.description = cleanText(patch.description, 'Description', MAX_SKILL_DESCRIPTION_CHARS);
  if (patch.content !== undefined) fields.content = cleanText(patch.content, 'Skill instructions', MAX_SKILL_CONTENT_CHARS);
  if (patch.enabled !== undefined) fields.enabled = Boolean(patch.enabled);
  if (!Object.keys(fields).length) throw new Error('No skill changes provided.');

  if (fields.name !== undefined || fields.description !== undefined || fields.content !== undefined) {
    const current = store.mode === 'cloud'
      ? (await supabase.from(TABLE).select('name,description,content').eq('id', id).eq('user_id', store.user.id).maybeSingle()).data
      : localSkills().find((item) => item.id === id);
    assertSafe(
      fields.name ?? current?.name ?? '',
      fields.description ?? current?.description ?? '',
      fields.content ?? current?.content ?? '',
    );
  }

  if (store.mode === 'cloud') {
    const { data, error } = await supabase.from(TABLE).update(fields)
      .eq('id', id).eq('user_id', store.user.id)
      .select(FIELDS).maybeSingle();
    if (error || !data) throw new Error(error?.message || 'Skill not found / not owned.');
    await refreshCustomSkills();
    return data;
  }

  const items = localSkills();
  const index = items.findIndex((item) => item.id === id);
  if (index < 0) throw new Error('Skill not found.');
  const next = { ...items[index], ...fields, updated_at: now() };
  items[index] = next;
  if (!saveJSON(LOCAL_KEY, items)) throw new Error('Local storage is full; the skill was not updated.');
  await refreshCustomSkills();
  return next;
}

export async function deleteCustomSkill(id) {
  if (!id) throw new Error('Skill id is required.');
  const store = await resolveStore();
  if (store.mode === 'cloud') {
    const { error } = await supabase.from(TABLE).delete().eq('id', id).eq('user_id', store.user.id);
    if (error) throw new Error(error.message);
    await refreshCustomSkills();
    return;
  }
  if (!saveJSON(LOCAL_KEY, localSkills().filter((item) => item.id !== id))) {
    throw new Error('Local storage is full; the skill was not deleted.');
  }
  await refreshCustomSkills();
}

/** Load custom skills into the chat selection cache. Never throws on mount. */
export async function refreshCustomSkills() {
  try {
    return await listCustomSkills();
  } catch (error) {
    console.warn('Custom skills unavailable:', error?.message || error);
    setCustomSkills([]);
    return { items: [], mode: 'local', reason: 'error' };
  }
}
