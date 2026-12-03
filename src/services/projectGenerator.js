// Validate AI-generated static projects before touching the editor.
// No eval, no path traversal, no unknown file types, bounded size.
export const MAX_PROJECT_FILES = 12;
export const MAX_FILE_CHARS = 120000;
export const MAX_TOTAL_CHARS = 400000;
const ALLOWED_EXT = /\.(html?|css|js|mjs|json|md|svg|txt)$/i;
const LANGUAGES = {
  html: 'html', htm: 'html', css: 'css', js: 'javascript', mjs: 'javascript',
  json: 'json', md: 'markdown', svg: 'xml', txt: 'text',
};

export function sanitizeFileName(value) {
  const raw = String(value || '').trim().replace(/\\/g, '/');
  const base = raw.split('/').filter(Boolean).pop() || '';
  const cleaned = base.replace(/[^A-Za-z0-9._-]/g, '-').replace(/^[.-]+/g, '');
  if (!cleaned) throw new Error('A generated file had no usable name.');
  if (cleaned.length > 64) throw new Error('A generated file name was too long.');
  if (!ALLOWED_EXT.test(cleaned)) throw new Error('Unsupported generated file type: ' + cleaned);
  return cleaned;
}

export function extractProjectPayload(text) {
  const source = String(text || '').trim();
  if (!source) throw new Error('The model returned an empty project.');
  const attempts = [source];
  const fenced = source.match(/(?:^|\n)[ \t]*\u0060\u0060\u0060(?:json)?\s*([\s\S]*?)\u0060\u0060\u0060/i);
  if (fenced) attempts.push(fenced[1].trim());
  const first = source.indexOf('{');
  const last = source.lastIndexOf('}');
  if (first >= 0 && last > first) attempts.push(source.slice(first, last + 1));
  for (const candidate of attempts) {
    try { return JSON.parse(candidate); } catch { /* try the next shape */ }
  }
  throw new Error('The model did not return valid project JSON. Nothing was replaced.');
}

export function parseGeneratedProject(text) {
  const payload = extractProjectPayload(text);
  const rawFiles = Array.isArray(payload && payload.files) ? payload.files : null;
  if (!rawFiles || rawFiles.length === 0) throw new Error('The model did not include any files.');
  if (rawFiles.length > MAX_PROJECT_FILES) throw new Error('The model returned too many files; nothing was replaced.');

  const seen = new Set();
  const files = [];
  let total = 0;
  for (const item of rawFiles) {
    if (!item || typeof item !== 'object') continue;
    const name = sanitizeFileName(item.name);
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    const content = typeof item.content === 'string' ? item.content : '';
    if (content.length > MAX_FILE_CHARS) throw new Error('Generated file ' + name + ' is too large.');
    total += content.length;
    if (total > MAX_TOTAL_CHARS) throw new Error('The generated project is too large; nothing was replaced.');
    seen.add(key);
    const extension = name.split('.').pop().toLowerCase();
    files.push({ name, language: LANGUAGES[extension] || 'text', content });
  }

  const entry = files.find((file) => /^index\.html?$/i.test(file.name)) || files.find((file) => /\.html?$/i.test(file.name));
  if (!entry || !entry.content.trim()) throw new Error('The generated project is missing an HTML entry file.');

  const title = typeof payload.title === 'string' && payload.title.trim()
    ? payload.title.trim().slice(0, 80)
    : 'AETHER Project';
  return { title, files };
}
