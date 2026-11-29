import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  isConfigured: vi.fn(() => true),
  from: vi.fn(),
  storageFrom: vi.fn(),
  upload: vi.fn(),
  createSignedUrl: vi.fn(),
  remove: vi.fn(),
}));

vi.mock('./supabase.js', () => ({
  supabase: {
    auth: { getUser: (...args) => mocks.getUser(...args) },
    from: (...args) => mocks.from(...args),
    storage: { from: (...args) => mocks.storageFrom(...args) },
  },
  supabaseConfigured: (...args) => mocks.isConfigured(...args),
}));

vi.mock('./storage.js', () => ({
  loadJSON: vi.fn(() => []),
  saveJSON: vi.fn(() => true),
  uid: vi.fn((prefix) => prefix + '-test-id'),
}));

const { uploadLibraryFile, getLibraryFileUrl, listLibraryItems, deleteLibraryFile, LIBRARY_BUCKET } = await import('./libraryService.js');
const USER_ID = '11111111-2222-4333-8444-555555555555';

describe('private Library storage service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isConfigured.mockReturnValue(true);
    mocks.getUser.mockResolvedValue({ data: { user: { id: USER_ID } }, error: null });
    mocks.storageFrom.mockReturnValue({
      upload: mocks.upload,
      createSignedUrl: mocks.createSignedUrl,
      remove: mocks.remove,
    });
  });

  it('uploads into the authenticated user folder and records metadata without file bytes', async () => {
    const file = { name: 'notes.txt', type: 'text/plain', size: 42 };
    const row = {
      id: 'library-row', user_id: USER_ID, name: file.name, type: file.type,
      size: file.size, folder: 'Research', kind: 'file',
      storage_path: USER_ID + '/test-notes.txt', created_at: '2026-11-30T00:00:00Z',
    };
    const single = vi.fn().mockResolvedValue({ data: row, error: null });
    const select = vi.fn(() => ({ single }));
    const insert = vi.fn(() => ({ select }));
    mocks.from.mockReturnValue({ insert });
    mocks.upload.mockResolvedValue({ data: { path: row.storage_path }, error: null });

    const result = await uploadLibraryFile(file, { folder: 'Research' });

    expect(mocks.storageFrom).toHaveBeenCalledWith(LIBRARY_BUCKET);
    expect(mocks.upload).toHaveBeenCalledWith(
      expect.stringMatching(new RegExp('^' + USER_ID + '/')),
      file,
      { contentType: 'text/plain', upsert: false },
    );
    const payload = insert.mock.calls[0][0];
    expect(payload.user_id).toBe(USER_ID);
    expect(payload.folder).toBe('Research');
    expect(payload.storage_path).toMatch(new RegExp('^' + USER_ID + '/'));
    expect(payload).not.toHaveProperty('dataUrl');
    expect(result).toEqual(row);
  });

  it('creates a short-lived signed URL only for a path owned by the current user', async () => {
    const item = { storage_path: USER_ID + '/private-file.png' };
    mocks.createSignedUrl.mockResolvedValue({ data: { signedUrl: 'https://signed.example/file' }, error: null });

    await expect(getLibraryFileUrl(item, 180)).resolves.toBe('https://signed.example/file');
    expect(mocks.createSignedUrl).toHaveBeenCalledWith(item.storage_path, 180);

    await expect(getLibraryFileUrl({ storage_path: 'another-user/private-file.png' })).rejects.toThrow('not owned');
    expect(mocks.createSignedUrl).toHaveBeenCalledTimes(1);
  });

  it('deletes metadata and the private object only for the authenticated owner', async () => {
    const item = { id: 'library-id', user_id: USER_ID, storage_path: USER_ID + '/private.txt' };
    const maybeSingle = vi.fn().mockResolvedValue({ data: item, error: null });
    const readEq = vi.fn(() => ({ maybeSingle }));
    const select = vi.fn(() => ({ eq: readEq }));
    const deleteEqUser = vi.fn().mockResolvedValue({ error: null });
    const deleteEqId = vi.fn(() => ({ eq: deleteEqUser }));
    const remove = vi.fn().mockResolvedValue({ error: null });
    mocks.from.mockReturnValue({
      select,
      delete: vi.fn(() => ({ eq: deleteEqId })),
    });
    mocks.storageFrom.mockReturnValue({ remove });

    await expect(deleteLibraryFile('library-id')).resolves.toBeUndefined();
    expect(readEq).toHaveBeenCalledWith('id', 'library-id');
    expect(deleteEqUser).toHaveBeenCalledWith('user_id', USER_ID);
    expect(remove).toHaveBeenCalledWith([item.storage_path]);
  });

  it('lists cloud Library rows under the authenticated user scope', async () => {
    const rows = [{ id: 'one', user_id: USER_ID, name: 'file.txt' }];
    const order = vi.fn().mockResolvedValue({ data: rows, error: null });
    const eq = vi.fn(() => ({ order }));
    const select = vi.fn(() => ({ eq }));
    mocks.from.mockReturnValue({ select });

    await expect(listLibraryItems()).resolves.toEqual(rows);
    expect(mocks.from).toHaveBeenCalledWith('library_items');
    expect(select).toHaveBeenCalledWith('id,user_id,name,type,size,folder,kind,storage_path,created_at');
    expect(eq).toHaveBeenCalledWith('user_id', USER_ID);
    expect(order).toHaveBeenCalledWith('created_at', { ascending: false });
  });
});
