import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  isConfigured: vi.fn(() => true),
  from: vi.fn(),
}));

vi.mock('./supabase.js', () => ({
  supabase: {
    auth: { getUser: (...args) => mocks.getUser(...args) },
    from: (...args) => mocks.from(...args),
  },
  supabaseConfigured: (...args) => mocks.isConfigured(...args),
}));

vi.mock('./storage.js', () => ({
  loadJSON: vi.fn((_key, fallback) => fallback),
  saveJSON: vi.fn(() => true),
  uid: vi.fn((prefix) => prefix + '-test-id'),
}));

const { createMemory, updateMemory, getActiveMemoryContext, listMemories } = await import('./memoryService.js');
const USER_ID = '11111111-2222-4333-8444-555555555555';

describe('user-managed Memory service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isConfigured.mockReturnValue(true);
    mocks.getUser.mockResolvedValue({ data: { user: { id: USER_ID } }, error: null });
  });

  it('creates a memory with the authenticated user id and normalized content', async () => {
    const row = { id: 'memory-id', user_id: USER_ID, content: 'Prefer concise answers', category: 'preference', active: true };
    const single = vi.fn().mockResolvedValue({ data: row, error: null });
    const select = vi.fn(() => ({ single }));
    const insert = vi.fn(() => ({ select }));
    mocks.from.mockReturnValue({ insert });

    await expect(createMemory({ content: '  Prefer concise answers  ', category: 'preference' })).resolves.toEqual(row);
    expect(mocks.from).toHaveBeenCalledWith('memories');
    expect(insert).toHaveBeenCalledWith({
      user_id: USER_ID, content: 'Prefer concise answers', category: 'preference', active: true,
    });
  });

  it('rejects empty or oversized memory content before writing', async () => {
    await expect(createMemory({ content: '   ' })).rejects.toThrow('required');
    await expect(createMemory({ content: 'x'.repeat(1001) })).rejects.toThrow('1000');
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it('does not retrieve cloud memories when the account memory setting is disabled', async () => {
    const maybeSingle = vi.fn().mockResolvedValue({ data: { memory_enabled: false }, error: null });
    const eq = vi.fn(() => ({ maybeSingle }));
    const select = vi.fn(() => ({ eq }));
    mocks.from.mockReturnValue({ select });

    await expect(getActiveMemoryContext()).resolves.toBe('');
    expect(mocks.from).toHaveBeenCalledTimes(1);
    expect(mocks.from).toHaveBeenCalledWith('user_settings');
  });

  it('formats only active memory rows as bounded user context', async () => {
    const settingsMaybeSingle = vi.fn().mockResolvedValue({ data: { memory_enabled: true }, error: null });
    const settingsEq = vi.fn(() => ({ maybeSingle: settingsMaybeSingle }));
    const settingsSelect = vi.fn(() => ({ eq: settingsEq }));
    const rows = [
      { content: 'Prefers Roman Urdu', category: 'preference' },
      { content: 'Working on AETHER AI', category: 'project' },
    ];
    const limit = vi.fn().mockResolvedValue({ data: rows, error: null });
    const order = vi.fn(() => ({ limit }));
    const memoriesEqActive = vi.fn(() => ({ order }));
    const memoriesEqUser = vi.fn(() => ({ eq: memoriesEqActive }));
    const memoriesSelect = vi.fn(() => ({ eq: memoriesEqUser }));
    mocks.from.mockImplementation((table) => table === 'user_settings'
      ? { select: settingsSelect }
      : { select: memoriesSelect });

    const context = await getActiveMemoryContext({ maxItems: 2, maxChars: 500 });
    expect(context).toContain('User-approved saved memories');
    expect(context).toContain('[preference] Prefers Roman Urdu');
    expect(context).toContain('[project] Working on AETHER AI');
    expect(limit).toHaveBeenCalledWith(2);
  });

  it('updates only the authenticated owner memory row', async () => {
    const row = { id: 'memory-id', user_id: USER_ID, content: 'Updated note', category: 'workflow', active: true };
    const maybeSingle = vi.fn().mockResolvedValue({ data: row, error: null });
    const select = vi.fn(() => ({ maybeSingle }));
    const eqUser = vi.fn(() => ({ select }));
    const eqId = vi.fn(() => ({ eq: eqUser }));
    const update = vi.fn(() => ({ eq: eqId }));
    mocks.from.mockReturnValue({ update });

    await expect(updateMemory('memory-id', { content: ' Updated note ', category: 'workflow' })).resolves.toEqual(row);
    expect(update).toHaveBeenCalledWith({ content: 'Updated note', category: 'workflow' });
    expect(eqId).toHaveBeenCalledWith('id', 'memory-id');
    expect(eqUser).toHaveBeenCalledWith('user_id', USER_ID);
  });

  it('lists memories scoped to the authenticated user', async () => {
    const rows = [{ id: 'memory-id', user_id: USER_ID, content: 'A note' }];
    const order = vi.fn().mockResolvedValue({ data: rows, error: null });
    const eq = vi.fn(() => ({ order }));
    const select = vi.fn(() => ({ eq }));
    mocks.from.mockReturnValue({ select });

    await expect(listMemories()).resolves.toEqual(rows);
    expect(mocks.from).toHaveBeenCalledWith('memories');
    expect(eq).toHaveBeenCalledWith('user_id', USER_ID);
  });
});
