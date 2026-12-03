import { describe, expect, it } from 'vitest';
import { analyzeSecurityHeaders, normalizeTargetUrl } from './cyberAudit.js';

describe('cyberAudit authorized endpoint checks', () => {
  it('accepts https targets and strips fragments', () => {
    expect(normalizeTargetUrl('https://example.com/path#frag').toString()).toBe('https://example.com/path');
  });

  it('rejects non-http protocols and embedded credentials', () => {
    expect(() => normalizeTargetUrl('ftp://example.com')).toThrow(/http/i);
    expect(() => normalizeTargetUrl('https://user:pass@example.com')).toThrow(/credentials/i);
    expect(() => normalizeTargetUrl('')).toThrow(/URL/i);
  });

  it('reports present and missing security headers honestly', () => {
    const result = analyzeSecurityHeaders({
      'strict-transport-security': 'max-age=31536000',
      'content-security-policy': "default-src 'self'",
      'x-content-type-options': 'nosniff',
    });
    expect(result.total).toBe(6);
    expect(result.present).toBe(3);
    expect(result.score).toBe(50);
    expect(result.checks.find((c) => c.name === 'x-frame-options').present).toBe(false);
  });
});
