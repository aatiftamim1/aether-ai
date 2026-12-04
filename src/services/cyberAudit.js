// Authorized defensive endpoint checks. Browser-only, read-only, no payloads.
export const SECURITY_HEADERS = [
  { name: 'strict-transport-security', label: 'HSTS' },
  { name: 'content-security-policy', label: 'Content-Security-Policy' },
  { name: 'x-frame-options', label: 'X-Frame-Options' },
  { name: 'x-content-type-options', label: 'X-Content-Type-Options' },
  { name: 'referrer-policy', label: 'Referrer-Policy' },
  { name: 'permissions-policy', label: 'Permissions-Policy' },
];

export function normalizeTargetUrl(input) {
  const raw = String(input || '').trim();
  if (!raw) throw new Error('Enter an authorized URL.');
  let url;
  try { url = new URL(raw); } catch { throw new Error('That is not a valid URL. Include https://'); }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('Only http and https targets are supported.');
  if (url.username || url.password) throw new Error('Remove embedded credentials from the URL.');
  if (url.hash) url.hash = '';
  return url;
}

export function analyzeSecurityHeaders(headers) {
  const source = headers || {};
  const checks = SECURITY_HEADERS.map((h) => {
    const value = source[h.name] || source[h.name.toLowerCase()] || '';
    return { ...h, present: Boolean(value), value: String(value) };
  });
  const present = checks.filter((c) => c.present).length;
  return {
    checks,
    present,
    total: checks.length,
    score: Math.round((present / checks.length) * 100),
    httpsHint: 'HSTS only takes effect over HTTPS.',
  };
}
