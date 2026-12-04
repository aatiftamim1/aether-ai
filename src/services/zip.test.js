import { describe, expect, it } from 'vitest';
import { buildZip, crc32 } from './zip.js';

describe('zip export', () => {
  it('computes the standard CRC-32 check value', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xCBF43926);
  });

  it('writes a valid store-only archive with real file names', () => {
    const bytes = buildZip([
      { name: 'index.html', content: '<h1>Hello</h1>' },
      { name: 'styles.css', content: 'h1 { color: gold; }' },
    ]);
    const view = new DataView(bytes.buffer);
    expect(view.getUint32(0, true)).toBe(0x04034B50);
    const end = new DataView(bytes.buffer, bytes.length - 22, 22);
    expect(end.getUint32(0, true)).toBe(0x06054B50);
    expect(end.getUint16(10, true)).toBe(2);
    const text = new TextDecoder().decode(bytes);
    expect(text).toContain('index.html');
    expect(text).toContain('styles.css');
    expect(text).toContain('<h1>Hello</h1>');
  });

  it('strips directory traversal from archive entry names', () => {
    const bytes = buildZip([
      { name: '../../etc/passwd.html', content: 'x' },
      { name: 'index.html', content: 'y' },
    ]);
    const text = new TextDecoder().decode(bytes);
    expect(text).toContain('passwd.html');
    expect(text).not.toContain('../');
  });

  it('refuses an empty archive', () => {
    expect(() => buildZip([])).toThrow(/No files/);
    expect(() => buildZip([{ name: '   ', content: 'x' }])).toThrow(/No files/);
  });
});
