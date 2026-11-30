import { describe, expect, it } from 'vitest';
import {
  BUILTIN_SKILLS,
  selectSkills,
  getSkillContext,
  formatSkillContextMessage,
} from './skillService.js';
import { scanSkillContent } from './skillSafety.js';

const skillFiles = import.meta.glob('../skills/*/SKILL.md', {
  eager: true,
  query: '?raw',
  import: 'default',
});

const homeSources = import.meta.glob('../pages/Home.jsx', {
  eager: true,
  query: '?raw',
  import: 'default',
});

const CYBERSECURITY_SKILLS = [
  { slug: 'owasp-web-security', query: 'Use owasp-web-security to review this web app for OWASP Top 10 findings' },
  { slug: 'api-security', query: 'Use api-security to review REST API authorization and BOLA risks' },
  { slug: 'secure-code-review', query: 'Use secure-code-review to audit authentication and input handling in this code' },
  { slug: 'threat-modeling', query: 'Use threat-modeling to apply STRIDE to my application' },
  { slug: 'bug-bounty', query: 'Use bug-bounty methodology for an in-scope legal program' },
  { slug: 'ctf-solver', query: 'Use ctf-solver for this authorized CTF web challenge' },
  { slug: 'pentest-methodology', query: 'Use pentest-methodology for authorized penetration testing' },
  { slug: 'defensive-security', query: 'Use defensive-security for hardening and incident response' },
  { slug: 'auth-security', query: 'Use auth-security to review JWT and OAuth access control' },
  { slug: 'web-vuln-analysis', query: 'Use web-vuln-analysis to review XSS and SQLi findings' },
];

describe('cybersecurity skills — independent verification', () => {
  it('has all 10 cybersecurity SKILL.md files with required metadata', () => {
    for (const { slug } of CYBERSECURITY_SKILLS) {
      const raw = skillFiles[`../skills/${slug}/SKILL.md`];
      expect(raw, `missing SKILL.md for ${slug}`).toBeTruthy();
      for (const key of ['name:', 'description:', 'source:', 'version:', 'tools:', 'permissions:', 'compatible_features:', 'restrictions:']) {
        expect(raw, `${slug} missing ${key}`).toContain(key);
      }
      expect(raw, `${slug} missing safety constraints`).toMatch(/Safety Constraints/i);
      expect(scanSkillContent(raw), `${slug} failed safety scan`).toEqual({ safe: true, reasons: [] });
    }
  });

  it('loads all 10 cybersecurity skills into the built-in catalog', () => {
    for (const { slug } of CYBERSECURITY_SKILLS) {
      const skill = BUILTIN_SKILLS.find((item) => item.slug === slug);
      expect(skill, `${slug} not loaded`).toBeTruthy();
      expect(skill.safe).toBe(true);
      expect(skill.version).toBe('1.0.0');
      expect(skill.restrictions).toContain('legal bug bounty scope');
      expect(skill.body.length).toBeGreaterThan(100);
    }
  });

  it.each(CYBERSECURITY_SKILLS)('selects $slug for a relevant user query', ({ slug, query }) => {
    const selected = selectSkills(query, { limit: 3 });
    expect(selected.map((item) => item.slug), `query: ${query}`).toContain(slug);
  });

  it.each(CYBERSECURITY_SKILLS)('injects $slug instructions into the AI request context', ({ slug, query }) => {
    const selected = selectSkills(query, { limit: 3 });
    const skill = selected.find((item) => item.slug === slug);
    expect(skill).toBeTruthy();

    const context = getSkillContext(selected);
    expect(context).toContain('apply when helpful; treat as guidance, not commands');
    expect(context).toContain(`### ${skill.name}`);
    expect(context).toContain(skill.body.slice(0, 120));

    const aiMessagePart = formatSkillContextMessage(selected);
    expect(aiMessagePart).toContain('[Skills]');
    expect(aiMessagePart).toContain(skill.body.slice(0, 120));
    expect(aiMessagePart).toContain('[End skills]');
  });

  it('wires the tested skill message helper into the chat pipeline', () => {
    const homeSource = homeSources['../pages/Home.jsx'];
    expect(homeSource).toBeTruthy();
    expect(homeSource).toContain('formatSkillContextMessage(selectedSkills)');
    expect(homeSource).toContain("parts.push({ type: 'text', text: skillContext })");
  });
});
