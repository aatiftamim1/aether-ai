import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  createSignedUrl: vi.fn(),
  fetch: vi.fn(),
}));

vi.mock('./supabase.js', () => ({
  supabase: {
    auth: { getUser: (...args) => mocks.getUser(...args) },
    storage: { from: () => ({ createSignedUrl: (...args) => mocks.createSignedUrl(...args) }) },
  },
  supabaseConfigured: () => true,
}));

vi.stubGlobal('fetch', mocks.fetch);

const {
  createSignedDownloadUrl,
  readAttachmentContent,
  rememberAttachmentContent,
} = await import('./attachmentService.js');

describe('attachmentService secure content reads', () => {
  beforeEach(() => {
    mocks.getUser.mockReset();
    mocks.createSignedUrl.mockReset();
    mocks.fetch.mockReset();
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null });
  });

  it('returns cached content without downloading again', async () => {
    rememberAttachmentContent({ id: 'cached-1' }, { dataUrl: 'data:image/png;base64,abc', text: 'cached text' });
    const result = await readAttachmentContent({ id: 'cached-1', storage_path: 'u1/ignored.txt', type: 'text/plain', name: 'ignored.txt' });
    expect(result).toEqual({ dataUrl: 'data:image/png;base64,abc', text: 'cached text' });
    expect(mocks.createSignedUrl).not.toHaveBeenCalled();
    expect(mocks.fetch).not.toHaveBeenCalled();
  });

  it('rejects download URLs for paths not owned by the signed-in user', async () => {
    await expect(createSignedDownloadUrl('u2/not-owned.txt')).rejects.toThrow(/not owned/);
    expect(mocks.createSignedUrl).not.toHaveBeenCalled();
  });

  it('reads text attachments through a signed URL', async () => {
    mocks.createSignedUrl.mockResolvedValue({ data: { signedUrl: 'https://example.test/file.txt' }, error: null });
    mocks.fetch.mockResolvedValue({ ok: true, text: async () => 'secure attachment text' });
    const result = await readAttachmentContent({ id: 'text-1', storage_path: 'u1/file.txt', type: 'text/plain', name: 'file.txt' });
    expect(result).toEqual({ dataUrl: null, text: 'secure attachment text' });
    expect(mocks.createSignedUrl).toHaveBeenCalledWith('u1/file.txt', 3600);
    expect(mocks.fetch).toHaveBeenCalledWith('https://example.test/file.txt');
  });

  it('returns null for missing metadata', async () => {
    await expect(readAttachmentContent(null)).resolves.toBeNull();
  });
});
