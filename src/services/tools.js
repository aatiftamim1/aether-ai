// Explore AI tools directory (Project 2 §2). Local-first; real models in Project 3.
export const EXPLORE_TOOLS = [
  { id: 'writing', name: 'Writing Assistant', desc: 'Draft, rewrite, and polish text.', kind: 'text' },
  { id: 'research', name: 'Research Assistant', desc: 'Synthesize sources into clear answers.', kind: 'text' },
  { id: 'document', name: 'Document Analyzer', desc: 'Summarize and extract from documents.', kind: 'text' },
  { id: 'translation', name: 'Translation', desc: 'Translate between languages.', kind: 'text' },
  { id: 'math', name: 'Math Solver', desc: 'Solve arithmetic and equations.', kind: 'math' },
  { id: 'code', name: 'Code Assistant', desc: 'Write, explain, and refactor code.', kind: 'text' },
  { id: 'image', name: 'Image Generator', desc: 'Generate images from prompts.', kind: 'image', note: 'Authenticated image Edge Function · 5 per day.' },
  { id: 'voice', name: 'Voice Input', desc: 'Use browser speech recognition in the chat composer.', kind: 'voice', note: 'Opens guidance only; no standalone voice assistant runtime in this build.' },
  { id: 'presentation', name: 'Presentation Maker', desc: 'Build slide outlines.', kind: 'text' },
  { id: 'spreadsheet', name: 'Spreadsheet Assistant', desc: 'Work with tables and formulas.', kind: 'text' },
];

// Safe arithmetic ONLY (no eval). Supports + - * / ( ) numbers. Honest error otherwise.
export function solveMath(input) {
  const s = String(input || '').trim();
  if (!s) return { error: 'empty' };
  if (!/^[0-9+\-*/().\s]+$/.test(s)) return { error: 'only arithmetic + - * / ( ) numbers supported' };
  try {
    // simple recursive-descent parser (no eval), whitespace-safe
    let i = 0;
    const skipSpace = () => { while (i < s.length && s[i] === ' ') i++; };
    function parseExpr() {
      let v = parseTerm();
      for (;;) { skipSpace();
        if (s[i] === '+') { i++; v += parseTerm(); }
        else if (s[i] === '-') { i++; v -= parseTerm(); }
        else return v; }
    }
    function parseTerm() {
      let v = parseFactor();
      for (;;) { skipSpace();
        if (s[i] === '*') { i++; v *= parseFactor(); }
        else if (s[i] === '/') { i++; v /= parseFactor(); }
        else return v; }
    }
    function parseFactor() {
      skipSpace();
      if (s[i] === '(') { i++; const v = parseExpr(); skipSpace(); if (s[i] === ')') i++; return v; }
      if (s[i] === '-') { i++; return -parseFactor(); }
      if (s[i] === '+') { i++; return parseFactor(); }
      let num = ''; while (/[0-9.]/.test(s[i] || '')) num += s[i++];
      if (num === '') throw new Error('bad number');
      return parseFloat(num);
    }
    const result = parseExpr(); skipSpace();
    if (i < s.length) throw new Error('unexpected ' + s.slice(i));
    return { result };
  } catch (e) { return { error: e.message }; }
}
