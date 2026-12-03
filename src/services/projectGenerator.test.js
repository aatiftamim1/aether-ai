import { describe, expect, it } from 'vitest';
import { MAX_PROJECT_FILES, parseGeneratedProject, sanitizeFileName } from './projectGenerator.js';

const project = {
  title: 'Landing',
  files: [
    { name: 'index.html', content: '<html><body><h1>Hi</h1></body></html>' },
    { name: 'assets/styles.css', content: 'body { margin: 0; }' },
    { name: 'app.js', content: 'console.log("ready");' },
  ],
};
const fence = '\u0060\u0060\u0060';

describe('projectGenerator', () => {
  it('parses fenced JSON with prose and maps languages', () => {
    const text = 'Here is the project:\n' + fence + 'json\n' + JSON.stringify(project) + '\n' + fence + '\nEnjoy.';
    const parsed = parseGeneratedProject(text);
    expect(parsed.title).toBe('Landing');
    expect(parsed.files.map((file) => file.name)).toEqual(['index.html', 'styles.css', 'app.js']);
    expect(parsed.files.map((file) => file.language)).toEqual(['html', 'css', 'javascript']);
  });

  it('sanitizes traversal and rejects unknown file types', () => {
    expect(sanitizeFileName('../../evil.html')).toBe('evil.html');
    expect(sanitizeFileName('/tmp/My Page.html')).toBe('My-Page.html');
    expect(() => sanitizeFileName('run.exe')).toThrow(/Unsupported/);
    expect(() => sanitizeFileName('.')).toThrow(/no usable name/);
  });

  it('de-duplicates names and requires a non-empty HTML entry', () => {
    const parsed = parseGeneratedProject(JSON.stringify({
      files: [
        { name: 'index.html', content: '<main>ok</main>' },
        { name: 'INDEX.html', content: '<main>duplicate</main>' },
      ],
    }));
    expect(parsed.files).toHaveLength(1);
    expect(() => parseGeneratedProject(JSON.stringify({ files: [{ name: 'app.js', content: 'x' }] }))).toThrow(/HTML entry/);
    expect(() => parseGeneratedProject(JSON.stringify({ files: [{ name: 'index.html', content: '   ' }] }))).toThrow(/HTML entry/);
  });

  it('rejects invalid JSON and oversized projects', () => {
    expect(() => parseGeneratedProject('not json at all')).toThrow(/valid project JSON/);
    const tooMany = { files: Array.from({ length: MAX_PROJECT_FILES + 1 }, (_value, index) => ({ name: 'file' + index + '.html', content: 'x' })) };
    expect(() => parseGeneratedProject(JSON.stringify(tooMany))).toThrow(/too many files/);
    const oversized = { files: [{ name: 'index.html', content: 'x'.repeat(120001) }] };
    expect(() => parseGeneratedProject(JSON.stringify(oversized))).toThrow(/too large/);
  });
});
