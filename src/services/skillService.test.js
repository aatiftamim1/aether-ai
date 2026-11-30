import { describe, expect, it } from 'vitest';
import { BUILTIN_SKILLS, selectSkills, getSkillContext, listSkills } from './skillService.js';

describe('skill service', () => {
  it('loads built-in skills with name and description', () => {
    expect(BUILTIN_SKILLS.length).toBeGreaterThanOrEqual(38);
    for (const skill of BUILTIN_SKILLS) {
      expect(typeof skill.name).toBe('string');
      expect(skill.name.length).toBeGreaterThan(0);
      expect(typeof skill.description).toBe('string');
      expect(skill.description.length).toBeGreaterThan(0);
      expect(typeof skill.body).toBe('string');
      expect(skill.body.length).toBeGreaterThan(0);
      expect(skill.source).toBe('builtin');
    }
  });

  it('selects React skill for React-related tasks', () => {
    const skills = selectSkills('How do I use React hooks and state management?');
    expect(skills.length).toBeGreaterThan(0);
    expect(skills.some((s) => s.slug === 'react')).toBe(true);
  });

  it('selects Supabase skill for database tasks', () => {
    const skills = selectSkills('How do I set up RLS policies in Supabase?');
    expect(skills.length).toBeGreaterThan(0);
    expect(skills.some((s) => s.slug === 'supabase')).toBe(true);
  });

  it('selects security skill for security tasks', () => {
    const skills = selectSkills('How to prevent XSS and secure my app?');
    expect(skills.length).toBeGreaterThan(0);
    expect(skills.some((s) => s.slug === 'security')).toBe(true);
  });

  it('selects OWASP skill for web security review', () => {
    const skills = selectSkills('Review my web app for OWASP vulnerabilities');
    expect(skills.length).toBeGreaterThan(0);
    expect(skills.some((s) => s.slug === 'owasp-web-security')).toBe(true);
  });

  it('selects bug bounty skill for bug bounty tasks', () => {
    const skills = selectSkills('How to start bug bounty hunting?');
    expect(skills.length).toBeGreaterThan(0);
    expect(skills.some((s) => s.slug === 'bug-bounty')).toBe(true);
  });

  it('selects CTF skill for CTF challenges', () => {
    const skills = selectSkills('How to solve this CTF challenge?');
    expect(skills.length).toBeGreaterThan(0);
    expect(skills.some((s) => s.slug === 'ctf-solver')).toBe(true);
  });

  it('selects pentest skill for penetration testing', () => {
    const skills = selectSkills('Penetration testing methodology for authorized target');
    expect(skills.length).toBeGreaterThan(0);
    expect(skills.some((s) => s.slug === 'pentest-methodology')).toBe(true);
  });

  it('selects auth security skill for authentication review', () => {
    const skills = selectSkills('Review JWT authentication security');
    expect(skills.length).toBeGreaterThan(0);
    expect(skills.some((s) => s.slug === 'auth-security')).toBe(true);
  });

  it('selects debugging skill for error tasks', () => {
    const skills = selectSkills('My app crashes with an error, how to debug?');
    expect(skills.length).toBeGreaterThan(0);
    expect(skills.some((s) => s.slug === 'debugging')).toBe(true);
  });

  it('returns empty array for empty or null task', () => {
    expect(selectSkills('')).toEqual([]);
    expect(selectSkills(null)).toEqual([]);
    expect(selectSkills(undefined)).toEqual([]);
  });

  it('limits results to max 3 by default', () => {
    const skills = selectSkills('react typescript supabase cloudflare github debugging security agent');
    expect(skills.length).toBeLessThanOrEqual(3);
  });

  it('respects custom limit', () => {
    const skills = selectSkills('react typescript supabase', { limit: 1 });
    expect(skills.length).toBeLessThanOrEqual(1);
  });

  it('formats skill context with names and descriptions', () => {
    const skills = selectSkills('React hooks');
    const context = getSkillContext(skills);
    if (skills.length > 0) {
      expect(context).toContain('Relevant skills');
      expect(context).toContain(skills[0].name);
    }
  });

  it('returns empty string for empty skills', () => {
    expect(getSkillContext([])).toBe('');
    expect(getSkillContext(null)).toBe('');
  });

  it('lists all skills with required fields', () => {
    const list = listSkills();
    expect(list.length).toBe(BUILTIN_SKILLS.length);
    for (const item of list) {
      expect(typeof item.name).toBe('string');
      expect(typeof item.description).toBe('string');
      expect(typeof item.slug).toBe('string');
      expect(item.source).toBe('builtin');
    }
  });

  it('caps context size', () => {
    const all = BUILTIN_SKILLS;
    const context = getSkillContext(all);
    expect(context.length).toBeLessThanOrEqual(6500);
  });
});