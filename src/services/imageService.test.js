import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  configured: vi.fn(() => true),
  fetch: vi.fn(),
}));

vi.mock('./supabase.js', () => ({
  supabase: { auth: { getSession: (...args) => mocks.getSession(...args) } },
  supabaseConfigured: (...args) => mocks.configured(...args),
  SUPABASE_URL: 'https://project.supabase.co',
  SUPABASE_PUBLIC_KEY: 'public-key',
}));

const { generateImage } = await import('./imageService.js');

describe('secure Image Studio client', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('fetch', mocks.fetch);
    mocks.configured.mockReturnValue(true);
    mocks.getSession.mockResolvedValue({ data: { session: { access_token: 'user-token' } }, error: null });
  });

  it('sends prompt and aspect ratio to the authenticated Edge Function without provider secrets', async () => {
    const data = { imageDataUrl: 'data:image/png;base64,aGVsbG8=', model: 'google/gemini-3.1-flash-image', cost: 0.01 };
    mocks.fetch.mockResolvedValue({ ok: true, status: 200, text: async () => JSON.stringify(data), json: async () => data });

    await expect(generateImage({ prompt: '  A crystal castle  ', aspectRatio: '16:9' })).resolves.toEqual(data);
    expect(mocks.fetch).toHaveBeenCalledWith('https://project.supabase.co/functions/v1/image', expect.objectContaining({
      method: 'POST',
      headers: expect.objectContaining({
        apikey: 'public-key',
        Authorization: 'Bearer user-token',
      }),
      body: JSON.stringify({ prompt: 'A crystal castle', aspectRatio: '16:9' }),
    }));
    expect(JSON.stringify(mocks.fetch.mock.calls[0])).not.toContain('LLM_API_KEY');
  });

  it('requires a signed-in user before calling the function', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: null }, error: null });
    await expect(generateImage({ prompt: 'A castle' })).rejects.toThrow('Sign in');
    expect(mocks.fetch).not.toHaveBeenCalled();
  });

  it('surfaces a safe server error and rejects invalid image data', async () => {
    mocks.fetch.mockResolvedValueOnce({ ok: false, status: 429, text: async () => JSON.stringify({ error: 'Daily limit reached' }), json: async () => ({ error: 'Daily limit reached' }) });
    await expect(generateImage({ prompt: 'A castle' })).rejects.toThrow('Daily limit reached');

    mocks.fetch.mockResolvedValueOnce({ ok: true, status: 200, text: async () => JSON.stringify({ imageDataUrl: 'https://not-an-image.example' }), json: async () => ({ imageDataUrl: 'https://not-an-image.example' }) });
    await expect(generateImage({ prompt: 'A castle' })).rejects.toThrow('invalid image');
  });
});
