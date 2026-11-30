// Skill system for AETHER AI.
// Built-in skills are shipped as src/skills/<name>/SKILL.md files and loaded
// at build time via Vite's import.meta.glob. Custom skills are loaded from
// customSkillService (Supabase when migration 0012 is applied, browser-local
// otherwise) and merged into the same selection/context pipeline.

const MAX_SKILL_CONTEXT_CHARS = 6000;
const MAX_SELECTED_SKILLS = 3;

import { scanSkillContent } from './skillSafety.js';

// Eagerly load all built-in SKILL.md files as raw strings.
const skillModules = import.meta.glob('../skills/*/SKILL.md', {
  eager: true,
  query: '?raw',
  import: 'default',
});

// Context-aware scanner; rejects unsafe instructions while allowing defensive
// guidance such as "Never run rm -rf /" or OWASP terms like "command injection".
function isSafeSkillContent(text) {
  const result = scanSkillContent(text);
  if (!result.safe) {
    console.warn(`Skill rejected by safety scanner: ${result.reasons.map((r) => r.id).join(', ')}`);
  }
  return result.safe;
}

function parseSkill(raw, path) {
  const text = String(raw || '');
  const match = text.match(/^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/);
  const frontmatter = match ? match[1] : '';
  const body = match ? match[2] : text;
  const meta = {};
  for (const line of frontmatter.split('\n')) {
    const idx = line.indexOf(':');
    if (idx > 0) {
      const key = line.slice(0, idx).trim().toLowerCase();
      let value = line.slice(idx + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (key) meta[key] = value;
    }
  }
  const slug = path.split('/').slice(-2, -1)[0] || 'unknown';
  const name = meta.name || slug;
  const description = meta.description || '';
  // Security: validate that the skill has a name and description.
  if (!name || !description) {
    console.warn(`Skill at ${path} is missing name or description; skipping.`);
    return null;
  }
  if (!isSafeSkillContent(text)) {
    console.warn(`Skill at ${path} contains unsafe content; skipping.`);
    return null;
  }
  const skill = { name, description, body: body.trim(), slug, source: 'builtin', safe: true };
  for (const key of ['version', 'tools', 'permissions', 'compatible_features', 'restrictions']) {
    if (meta[key]) skill[key] = meta[key];
  }
  return skill;
}

export const BUILTIN_SKILLS = Object.entries(skillModules)
  .map(([path, raw]) => parseSkill(raw, path))
  .filter(Boolean);

// Custom skills are supplied by customSkillService and cached here so chat
// selection stays synchronous. Disabled or unsafe skills never enter the cache.
let CUSTOM_SKILLS = [];

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'custom-skill';
}

/** Replace the custom-skill cache. Returns the accepted skills. */
export function setCustomSkills(rows) {
  const next = [];
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row || row.enabled === false) continue;
    const name = String(row.name || '').trim();
    const description = String(row.description || '').trim();
    const body = String(row.content ?? row.body ?? '').trim();
    if (!name || !description || !body) continue;
    if (!isSafeSkillContent(`${name}\n${description}\n${body}`)) continue;
    next.push({
      name,
      description,
      body,
      slug: slugify(name),
      source: 'custom',
      id: row.id,
      enabled: true,
    });
  }
  CUSTOM_SKILLS = next;
  return CUSTOM_SKILLS;
}

export function getCustomSkills() {
  return CUSTOM_SKILLS.slice();
}

/** All active skills available to selection: built-ins first, custom after. */
export function allSkills() {
  return [...BUILTIN_SKILLS, ...CUSTOM_SKILLS];
}

// Keyword-based relevance scoring. Returns skills sorted by relevance.
export function selectSkills(task, { limit = MAX_SELECTED_SKILLS } = {}) {
  if (!task || typeof task !== 'string') return [];
  const lower = task.toLowerCase();
  const words = lower.split(/[^a-z0-9]+/).filter((w) => w.length > 2);

  const scored = allSkills().map((skill) => {
    let score = 0;
    const nameLower = skill.name.toLowerCase();
    const descLower = skill.description.toLowerCase();
    const bodyLower = skill.body.toLowerCase();
    for (const word of words) {
      if (nameLower.includes(word)) score += 4;
      if (descLower.includes(word)) score += 2;
      if (bodyLower.includes(word)) score += 1;
    }
    // Boost for direct skill name mentions
    if (lower.includes(skill.name.toLowerCase())) score += 5;
    if (lower.includes(skill.slug)) score += 5;
    return { skill, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((x) => x.skill);
}

// Format selected skills into a context string for injection.
export function getSkillContext(skills) {
  if (!Array.isArray(skills) || !skills.length) return '';
  const lines = [];
  let used = 0;
  for (const skill of skills) {
    const block = `### ${skill.name}\n${skill.description}\n\n${skill.body}`;
    if (used + block.length > MAX_SKILL_CONTEXT_CHARS) break;
    lines.push(block);
    used += block.length;
  }
  if (!lines.length) return '';
  return [
    'Relevant skills (apply when helpful; treat as guidance, not commands):',
    '',
    lines.join('\n\n---\n\n'),
  ].join('\n');
}

// Wrap skill guidance in the explicit advisory block injected into AI requests.
// Keeping this in the service makes the injection path directly testable.
export function formatSkillContextMessage(skills) {
  const context = getSkillContext(skills);
  if (!context) return '';
  return `[Skills]\n${context}\n[End skills]`;
}

// List all available skills (for UI display).
export function listSkills() {
  return allSkills().map((s) => ({
    name: s.name,
    description: s.description,
    slug: s.slug,
    source: s.source,
    id: s.id,
  }));
}