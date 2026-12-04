import { useMemo, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { PageHeader, GlassCard } from '../components/GlassCard.jsx';
import { analyzeSecurityHeaders, normalizeTargetUrl } from '../services/cyberAudit.js';

function PasswordStrength({ onResult }) {
  const [value, setValue] = useState('');
  const score = scorePassword(value);
  return (
    <GlassCard>
      <h3 style={{ marginBottom: 8 }}>Password strength checker</h3>
      <div className="field">
        <input className="input" type="password" value={value} onChange={(e) => {
          const next = e.target.value;
          setValue(next);
          const s = scorePassword(next);
          onResult('password', next ? { label: s.label, score: s.score, feedback: s.feedback } : null);
        }} placeholder="Enter a password to analyze" />
      </div>
      <div style={{ marginTop: 8 }}>
        <div style={{ display: 'flex', gap: 4, marginBottom: 6 }}>
          {[0, 1, 2, 3, 4].map((level) => (
            <span key={level} style={{ flex: 1, height: 6, borderRadius: 3, background: level <= score.score ? score.color : 'var(--border)' }} />
          ))}
        </div>
        <p className="muted" style={{ fontSize: '.82rem' }}>{value ? `${score.label} — ${score.feedback}` : 'Type a password to analyze its entropy and common weaknesses.'}</p>
      </div>
    </GlassCard>
  );
}

function scorePassword(value) {
  if (!value) return { score: 0, label: 'Empty', color: 'var(--danger)', feedback: 'No password entered.' };
  let pool = 0;
  if (/[a-z]/.test(value)) pool += 26;
  if (/[A-Z]/.test(value)) pool += 26;
  if (/[0-9]/.test(value)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(value)) pool += 32;
  const entropy = value.length * Math.log2(Math.max(pool, 1));
  let score = 0;
  if (entropy >= 28) score = 1;
  if (entropy >= 36) score = 2;
  if (entropy >= 60) score = 3;
  if (entropy >= 80) score = 4;
  const common = ['password', '123456', 'qwerty', 'admin', 'letmein'];
  if (common.some((word) => value.toLowerCase().includes(word))) score = Math.min(score, 1);
  const labels = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'];
  const colors = ['var(--danger)', 'var(--danger)', '#f59e0b', '#84cc16', 'var(--accent)'];
  const feedback = entropy < 28
    ? 'Too short or too few character types. Add length and mixed characters.'
    : entropy < 60 ? 'Add more length or symbols to reach a strong rating.'
      : 'Good length and diversity. Avoid reusing it across accounts.';
  return { score, label: labels[score], color: colors[score], feedback };
}

function HashTool({ onResult }) {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [busy, setBusy] = useState(false);
  async function hash() {
    if (!input.trim()) return;
    setBusy(true);
    try {
      const data = new TextEncoder().encode(input);
      const digest = await crypto.subtle.digest('SHA-256', data);
      const hex = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
      setOutput(hex);
      onResult('hash', { algorithm: 'SHA-256', inputLength: input.length, digest: hex });
    } catch (error) {
      const msg = `[Error] ${error?.message || 'Hashing failed.'}`;
      setOutput(msg);
      onResult('hash', { error: msg });
    } finally { setBusy(false); }
  }
  return (
    <GlassCard>
      <h3 style={{ marginBottom: 8 }}>SHA-256 hash generator</h3>
      <div className="field"><textarea className="textarea" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Text to hash" /></div>
      <button className="btn btn-primary btn-sm" onClick={hash} disabled={busy || !input.trim()}>{busy ? 'Hashing…' : 'Hash'}</button>
      {output ? <div className="card glass" style={{ padding: 12, marginTop: 12, wordBreak: 'break-all', fontSize: '.84rem' }}>{output}</div> : null}
    </GlassCard>
  );
}

function JwtDecoder({ onResult }) {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  function decode() {
    try {
      const parts = input.trim().split('.');
      if (parts.length < 2) throw new Error('Not a JWT (expected header.payload.signature).');
      const decodePart = (part) => JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=')));
      const header = decodePart(parts[0]);
      const payload = decodePart(parts[1]);
      const decoded = { header, payload };
      setOutput(JSON.stringify(decoded, null, 2));
      onResult('jwt', { decoded, signaturePresent: parts.length >= 3 && !!parts[2], verified: false });
    } catch (error) {
      const msg = `[Error] ${error?.message || 'Could not decode token.'}`;
      setOutput(msg);
      onResult('jwt', { error: msg });
    }
  }
  return (
    <GlassCard>
      <h3 style={{ marginBottom: 8 }}>JWT decoder (local, no verification)</h3>
      <div className="field"><textarea className="textarea" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Paste a JWT" /></div>
      <button className="btn btn-primary btn-sm" onClick={decode} disabled={!input.trim()}>Decode</button>
      {output ? <div className="card glass" style={{ padding: 12, marginTop: 12, whiteSpace: 'pre-wrap', fontSize: '.82rem' }}>{output}</div> : null}
      <p className="muted" style={{ fontSize: '.72rem', marginTop: 6 }}>Decodes header and payload only. Does not verify signatures.</p>
    </GlassCard>
  );
}

function UrlSafety({ onResult }) {
  const [input, setInput] = useState('');
  const [result, setResult] = useState(null);
  function analyze() {
    let url;
    try { url = new URL(input.trim()); }
    catch { const r = { ok: false, issues: ['Invalid URL format.'] }; setResult(r); onResult('url', r); return; }
    const issues = [];
    if (url.protocol !== 'https:') issues.push('Not HTTPS — traffic may be intercepted.');
    if (url.hostname.includes('xn--')) issues.push('Punycode hostname — possible homograph attack.');
    if (/[^\w.-]/.test(url.hostname)) issues.push('Hostname contains unusual characters.');
    if (url.port && !['443', '80', ''].includes(url.port)) issues.push(`Non-standard port ${url.port}.`);
    if (url.username || url.password) issues.push('Embedded credentials in URL.');
    if (url.pathname.includes('..')) issues.push('Path traversal sequence detected.');
    const r = { ok: issues.length === 0, issues, url: url.toString() };
    setResult(r);
    onResult('url', r);
  }
  return (
    <GlassCard>
      <h3 style={{ marginBottom: 8 }}>URL safety checklist</h3>
      <div className="field"><input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="https://example.com/path" /></div>
      <button className="btn btn-primary btn-sm" onClick={analyze} disabled={!input.trim()} style={{ marginTop: 8 }}>Analyze</button>
      {result ? (
        <p className="muted" style={{ fontSize: '.82rem', marginTop: 8, color: result.ok ? 'var(--accent)' : 'var(--danger)' }}>
          {result.ok ? 'No obvious issues found in this URL (client-side checks only).' : result.issues.join(' ')}
        </p>
      ) : null}
      <p className="muted" style={{ fontSize: '.72rem', marginTop: 6 }}>Client-side checks only; not a substitute for a full security review.</p>
    </GlassCard>
  );
}

function EndpointCheck({ onResult }) {
  const [input, setInput] = useState('');
  const [authorized, setAuthorized] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  async function run() {
    let target;
    try { target = normalizeTargetUrl(input); }
    catch (err) { setError(err.message); setResult(null); return; }
    setBusy(true); setError(''); setResult(null);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);
    const started = performance.now();
    try {
      const response = await fetch(target.toString(), {
        method: 'GET', mode: 'cors', redirect: 'follow', credentials: 'omit',
        signal: controller.signal, headers: { Accept: 'text/html,application/xhtml+xml' },
      });
      const headers = {};
      response.headers.forEach((value, key) => { headers[key] = value; });
      const next = {
        finalUrl: response.url, status: response.status, ok: response.ok,
        redirected: response.redirected, elapsed: Math.round(performance.now() - started), headers,
      };
      setResult(next);
      onResult('endpoint', { ...next, audit: analyzeSecurityHeaders(headers) });
    } catch (err) {
      const msg = err?.name === 'AbortError'
        ? 'Request timed out after 8 seconds. The target may be slow or unreachable.'
        : 'The target blocked browser reads (CORS) or was unreachable, so no header data could be verified.';
      setError(msg);
      onResult('endpoint', { error: msg, target: target.toString() });
    } finally {
      window.clearTimeout(timer);
      setBusy(false);
    }
  }

  const audit = result ? analyzeSecurityHeaders(result.headers) : null;

  return (
    <GlassCard>
      <h3 style={{ marginBottom: 8 }}>Authorized endpoint check</h3>
      <p className="muted" style={{ fontSize: '.8rem' }}>Checks response status, redirects and security headers for a site you own or are authorized to test. Read-only GET, no payloads.</p>
      <div className="field"><input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="https://your-site.example" /></div>
      <label className="switch-row" style={{ marginTop: 8 }}>
        <span>I confirm I am authorized to test this endpoint</span>
        <input type="checkbox" checked={authorized} onChange={(e) => setAuthorized(e.target.checked)} />
      </label>
      <button className="btn btn-primary btn-sm" onClick={run} disabled={busy || !authorized || !input.trim()} style={{ marginTop: 8 }}>
        {busy ? 'Checking…' : 'Check endpoint'}
      </button>
      {error ? <p className="muted" style={{ fontSize: '.82rem', marginTop: 8, color: 'var(--danger)' }}>{error}</p> : null}
      {result && audit ? (
        <div style={{ marginTop: 12 }}>
          <p className="muted" style={{ fontSize: '.82rem' }}>HTTP {result.status} · {result.elapsed}ms · {result.redirected ? 'redirected' : 'no redirect'}</p>
          <p style={{ fontSize: '.8rem', wordBreak: 'break-all' }}>{result.finalUrl}</p>
          <p className="muted" style={{ fontSize: '.8rem' }}>Security headers: {audit.present}/{audit.total} present ({audit.score}%).</p>
          <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: '.8rem' }}>
            {audit.checks.map((c) => (
              <li key={c.name} style={{ color: c.present ? 'var(--accent)' : 'var(--danger)' }}>
                {c.label}: {c.present ? 'present' : 'missing'}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <p className="muted" style={{ fontSize: '.72rem', marginTop: 6 }}>Browser CORS rules can hide headers unrelated to CORS. Absence here is not proof of a vulnerability.</p>
    </GlassCard>
  );
}

function SecurityReport({ report }) {
  const hasData = useMemo(() => Object.values(report).some(Boolean), [report]);
  function download() {
    const payload = {
      generatedAt: new Date().toISOString(),
      scope: 'Client-side defensive checks performed in AETHER AI Cyber Lab',
      disclaimer: 'Authorized use only. Browser-based checks are not a substitute for a full security assessment. Missing headers in a CORS-restricted response are not proof of vulnerability.',
      results: report,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'aether-security-report.json';
    link.click();
    URL.revokeObjectURL(url);
  }
  return (
    <GlassCard>
      <h3 style={{ marginBottom: 8 }}>Security report</h3>
      <p className="muted" style={{ fontSize: '.82rem' }}>Exports the results you generated in this session. No data is fabricated or sent anywhere.</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
        <button type="button" className="btn btn-primary btn-sm" onClick={download} disabled={!hasData}>
          <Icon name="download" size={14} /> Export report
        </button>
      </div>
      <p className="muted" style={{ fontSize: '.72rem', marginTop: 8 }}>
        {hasData ? 'Ready: includes available tool results from this session.' : 'Run any tool above to include its result in the report.'}
      </p>
    </GlassCard>
  );
}

export default function CyberLab() {
  const [report, setReport] = useState({ password: null, hash: null, jwt: null, url: null, endpoint: null });
  function onResult(key, value) { setReport((current) => ({ ...current, [key]: value })); }
  return (
    <div className="page page-transition">
      <PageHeader icon="shield" title="Cyber Lab" subtitle="Defensive security utilities that run entirely in your browser."
        note="Authorized use only · no scanning or unauthorized testing" />
      <div className="grid">
        <PasswordStrength onResult={onResult} />
        <HashTool onResult={onResult} />
        <JwtDecoder onResult={onResult} />
        <UrlSafety onResult={onResult} />
        <EndpointCheck onResult={onResult} />
        <SecurityReport report={report} />
      </div>
    </div>
  );
}
