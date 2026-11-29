import { Fragment, memo, useMemo } from 'react';
import hljs from 'highlight.js/lib/core';
import DOMPurify from 'dompurify';

// register only common languages to keep the bundle small
import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import css from 'highlight.js/lib/languages/css';
import json from 'highlight.js/lib/languages/json';
import python from 'highlight.js/lib/languages/python';
import bash from 'highlight.js/lib/languages/bash';
import sql from 'highlight.js/lib/languages/sql';
import markdown from 'highlight.js/lib/languages/markdown';

hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('js', javascript);
hljs.registerLanguage('jsx', javascript);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('ts', typescript);
hljs.registerLanguage('tsx', typescript);
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('html', xml);
hljs.registerLanguage('css', css);
hljs.registerLanguage('json', json);
hljs.registerLanguage('python', python);
hljs.registerLanguage('py', python);
hljs.registerLanguage('bash', bash);
hljs.registerLanguage('sh', bash);
hljs.registerLanguage('shell', bash);
hljs.registerLanguage('sql', sql);
hljs.registerLanguage('markdown', markdown);
hljs.registerLanguage('md', markdown);

// Safe Markdown renderer -> React nodes. Only syntax-highlighted CODE uses
// dangerouslySetInnerHTML, sanitized by DOMPurify (span.hljs-* only).
// Supports: fenced code (syntax highlight via highlight.js), inline code,
// **bold**, *italic*, [links](safe http/https/mailto), # headings, - lists, > quotes.
// Anything unknown stays plain text. No raw HTML injection.

function escapeInline(text) { return text; } // we build React nodes, never HTML strings

function renderInline(text, keyPrefix) {
  const nodes = [];
  let rest = String(text);
  let key = 0;
  // tokenize inline code, bold, italic, links
  const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*\n]+\*)|(\[[^\]]+\]\([^)]+\))/g;
  let last = 0; let m;
  while ((m = re.exec(rest)) !== null) {
    if (m.index > last) nodes.push(<Fragment key={`${keyPrefix}-t${key++}`}>{escapeInline(rest.slice(last, m.index))}</Fragment>);
    const tok = m[0];
    if (tok.startsWith('`')) {
      nodes.push(<code key={`${keyPrefix}-c${key++}`} className="md-inline-code">{tok.slice(1, -1)}</code>);
    } else if (tok.startsWith('**')) {
      nodes.push(<strong key={`${keyPrefix}-b${key++}`}>{renderInline(tok.slice(2, -2), `${keyPrefix}-b${key}`)}</strong>);
    } else if (tok.startsWith('*')) {
      nodes.push(<em key={`${keyPrefix}-i${key++}`}>{renderInline(tok.slice(1, -1), `${keyPrefix}-i${key}`)}</em>);
    } else {
      const lm = /\[([^\]]+)\]\(([^)]+)\)/.exec(tok);
      const label = lm?.[1] ?? tok; const href = lm?.[2] ?? '';
      const safe = /^(https?:|mailto:|\/|#)/i.test(href) ? href : '#';
      nodes.push(<a key={`${keyPrefix}-a${key++}`} href={safe} target={safe.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer nofollow">{label}</a>);
    }
    last = m.index + tok.length;
  }
  if (last < rest.length) nodes.push(<Fragment key={`${keyPrefix}-t${key++}`}>{escapeInline(rest.slice(last))}</Fragment>);
  return nodes;
}

function highlight(code, lang) {
  try {
    if (lang && hljs.getLanguage(lang)) return hljs.highlight(code, { language: lang }).value;
    return hljs.highlightAuto(code).value;
  } catch { return escapeHtml(code); }
}
function escapeHtml(s) { return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

// hljs output is its own escaped HTML; we sanitize by only allowing its spans.
// We render highlighted code inside a pre/code; hljs returns escaped text + <span class>.
// To stay XSS-safe WITHOUT dangerouslySetInnerHTML for arbitrary content, we
// only use hljs output (which escapes the source) inside a code element.
export default memo(function Markdown({ text }) {
  return useMemo(() => {
    const lines = String(text ?? '').split('\n');
  const blocks = [];
  let i = 0; let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    // fenced code
    if (line.trimStart().startsWith('```')) {
      const lang = line.trimStart().slice(3).trim();
      const buf = []; i++;
      while (i < lines.length && !lines[i].trimStart().startsWith('```')) { buf.push(lines[i]); i++; }
      i++; // closing fence
      const code = buf.join('\n');
      const html = highlight(code, lang); // hljs-escaped
      blocks.push(
        <pre key={`pre${key++}`} className="md-code">
          {lang ? <span className="md-lang">{lang}</span> : null}
          {/* hljs escaped source + span.hljs-*; sanitized by DOMPurify */}
          <code className={lang ? `language-${lang}` : ''} dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html, { ALLOWED_TAGS: ['span'], ALLOWED_ATTR: ['class'] }) }} />
        </pre>
      );
      continue;
    }

    // headings
    const h = /^(#{1,3})\s+(.*)/.exec(line);
    if (h) { const lvl = h[1].length; const Tag = `h${lvl + 2}`; blocks.push(<Tag key={`h${key++}`} className="md-h">{renderInline(h[2], `h${key}`)}</Tag>); i++; continue; }

    // blockquote
    if (line.trimStart().startsWith('>')) { blocks.push(<blockquote key={`q${key++}`}>{renderInline(line.replace(/^\s*>\s?/, ''), `q${key}`)}</blockquote>); i++; continue; }

    // unordered list (group consecutive)
    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*]\s+/, '')); i++; }
      blocks.push(<ul key={`ul${key++}`}>{items.map((it, j) => <li key={j}>{renderInline(it, `li${key}-${j}`)}</li>)}</ul>);
      continue;
    }

    // blank
    if (line.trim() === '') { i++; continue; }

    // paragraph
    blocks.push(<p key={`p${key++}`}>{renderInline(line, `p${key}`)}</p>); i++;
  }

    return <div className="md">{blocks}</div>;
  }, [text]);
});
