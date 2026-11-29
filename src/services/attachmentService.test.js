import { describe, it, expect } from 'vitest';
import { validateFile, MAX_BYTES, ALLOWED_TYPES } from './attachmentService.js';

describe('attachmentService.validateFile', () => {
  it('rejects no file', () => { expect(validateFile(null).ok).toBe(false); });
  it('rejects empty', () => { expect(validateFile({ name: 'a.txt', type: 'text/plain', size: 0 }).ok).toBe(false); });
  it('rejects too large', () => { expect(validateFile({ name: 'a.txt', type: 'text/plain', size: MAX_BYTES + 1 }).ok).toBe(false); });
  it('rejects disallowed type', () => { expect(validateFile({ name: 'a.exe', type: 'application/x-msdownload', size: 100 }).ok).toBe(false); });
  it('accepts allowed image', () => { expect(validateFile({ name: 'a.png', type: 'image/png', size: 100 }).ok).toBe(true); });
  it('accepts allowed pdf', () => { expect(validateFile({ name: 'a.pdf', type: 'application/pdf', size: 1000 }).ok).toBe(true); });
  it('has safe allowlist', () => { expect(ALLOWED_TYPES.has('image/png')).toBe(true); expect(ALLOWED_TYPES.has('application/x-msdownload')).toBe(false); });
});
