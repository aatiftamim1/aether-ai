import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  from: vi.fn(),
  remove: vi.fn(),
}));

vi.mock('./supabase.js', () => ({
  supabase: {
    auth: { getUser: (...args) => mocks.getUser(...args) },
    from: (...args) => mocks.from(...args),
    storage: { from: () => ({ remove: (...args) => mocks.remove(...args) }) },
  },
  supabaseConfigured: () => true,
}));

const { deleteAttachment } = await import('./attachmentService.js');

describe('attachmentService delete', () => {
  beforeEach(() => {
    mocks.getUser.mockReset();
    mocks.from.mockReset();
    mocks.remove.mockReset();
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null });
  });

  it('deletes owned attachment metadata and storage object', async () => {
    let fromCalls = 0;
    mocks.from.mockImplementation(() => {
      fromCalls += 1;
      if (fromCalls === 1) {
        return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { id: 'a1', user_id: 'u1', storage_path: 'u1/file.txt' }, error: null }) }) }) };
      }
      return { delete: () => ({ eq: () => ({ eq: async () => ({ error: null }) }) }) };
    });
    mocks.remove.mockResolvedValue({ error: null });
    await expect(deleteAttachment('a1')).resolves.toBeUndefined();
    expect(mocks.remove).toHaveBeenCalledWith(['u1/file.txt']);
  });

  it('rejects attachments not owned by the signed-in user', async () => {
    mocks.from.mockImplementation(() => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { id: 'a1', user_id: 'u2', storage_path: 'u2/file.txt' }, error: null }) }) }),
    }));
    await expect(deleteAttachment('a1')).rejects.toThrow(/not owned/);
    expect(mocks.remove).not.toHaveBeenCalled();
  });

  it('reports storage cleanup failure after metadata deletion', async () => {
    let fromCalls = 0;
    mocks.from.mockImplementation(() => {
      fromCalls += 1;
      if (fromCalls === 1) {
        return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { id: 'a1', user_id: 'u1', storage_path: 'u1/file.txt' }, error: null }) }) }) };
      }
      return { delete: () => ({ eq: () => ({ eq: async () => ({ error: null }) }) }) };
    });
    mocks.remove.mockResolvedValue({ error: { message: 'storage unavailable' } });
    await expect(deleteAttachment('a1')).rejects.toThrow(/storage cleanup failed/);
  });
});
