import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  loadJSON: vi.fn(() => []),
}));

vi.mock('./supabase.js', () => ({
  supabase: { auth: { getUser: (...args) => mocks.getUser(...args) } },
  supabaseConfigured: () => true,
}));

vi.mock('./storage.js', () => ({
  loadJSON: (...args) => mocks.loadJSON(...args),
  saveJSON: vi.fn(),
  uid: vi.fn(),
}));

const { listConversations } = await import('./chatService.js');

describe('chatService authentication fallback', () => {
  beforeEach(() => {
    mocks.getUser.mockReset();
    mocks.loadJSON.mockClear();
  });

  it('does not fall back to local conversations when Supabase is configured but signed out', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });

    await expect(listConversations()).rejects.toThrow(
      'Authentication required. Sign in to use cloud conversations.'
    );
    expect(mocks.loadJSON).not.toHaveBeenCalled();
  });

  it('does not fall back to local conversations when Supabase auth lookup fails', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: { message: 'session lookup failed' } });

    await expect(listConversations()).rejects.toThrow('session lookup failed');
    expect(mocks.loadJSON).not.toHaveBeenCalled();
  });
});
