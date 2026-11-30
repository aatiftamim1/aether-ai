import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { NAVIGATION, PAGE_TITLES, ROUTES } from '../data/navigation.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const app = read('../App.jsx');
const page = read('./Skills.jsx');
const service = read('../services/customSkillService.js');
const skills = read('../services/skillService.js');
const css = read('../styles/components.css');

describe('custom skills page wiring', () => {
  it('exposes a real Skills route in desktop and hash navigation', () => {
    const config = NAVIGATION.find((group) => group.label === 'CONFIG');
    const item = config.children.find((child) => child.route === 'skills');
    expect(item).toMatchObject({ label: 'Skills', route: 'skills' });
    expect(PAGE_TITLES.skills).toBe('Skills');
    expect(ROUTES).toContain('skills');
    expect(app).toContain("const Skills = lazy(() => import('./pages/Skills.jsx'));");
    expect(app).toContain("case 'skills': return <Skills />;");
    expect(app).toContain('refreshCustomSkills();');
  });

  it('uses the real custom skill service instead of mock data', () => {
    for (const fn of ['listCustomSkills', 'createCustomSkill', 'updateCustomSkill', 'deleteCustomSkill']) {
      expect(page).toContain(fn);
    }
    expect(page).not.toMatch(/mockData|sample skill|demo skill|placeholder skill/i);
    expect(page).toContain('PageHeader');
    expect(page).toContain('Built-in skills');
    expect(page).toContain('BUILTIN_SKILLS.map');
  });

  it('reports the actual storage mode and migration state', () => {
    expect(service).toContain("reason: 'migration-missing'");
    expect(service).toContain("reason: 'signed-out'");
    expect(service).toContain('custom_skills');
    expect(page).toContain('migration 0012');
    expect(page).toContain('Synced with your Aether account.');
    expect(page).not.toContain('fake');
  });

  it('validates and safety-scans every write, and enforces the limit', () => {
    expect(service).toContain('scanSkillContent');
    expect(service).toContain('MAX_CUSTOM_SKILLS');
    expect(service).toContain('Skill blocked by the safety scanner');
    expect(service).toContain('Local storage is full');
    expect(service).toContain("insert({ user_id: store.user.id, ...clean })");
    expect(service).toContain(".eq('user_id', store.user.id)");
  });

  it('merges custom skills into chat selection and skips unsafe entries', () => {
    expect(skills).toContain('export function setCustomSkills');
    expect(skills).toContain('export function allSkills');
    expect(skills).toContain('const scored = allSkills().map');
    expect(skills).toContain("source: 'custom'");
    expect(skills).toContain('if (!isSafeSkillContent(');
  });

  it('keeps skill rows usable on phones', () => {
    expect(css).toContain('.skill-row { display: flex;');
    expect(css).toMatch(/@media \(max-width: 520px\) \{\s*\.skill-row \{ flex-wrap: wrap; \}/);
    expect(css).toContain('.skill-content {');
    expect(css).toContain('white-space: pre-wrap');
  });
});
