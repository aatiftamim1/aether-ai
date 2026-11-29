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

const { addProjectFile, getProjectFileUrl, PROJECT_FILE_BUCKET, listProjects } = await import('./projectService.js');
const USER_ID = '11111111-2222-4333-8444-555555555555';
const PROJECT_ID = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';

describe('private Project file storage', () => {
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

  it('uploads project files under the verified user and project path', async () => {
    const file = { name: 'spec.txt', type: 'text/plain', size: 64 };
    const projectMaybeSingle = vi.fn().mockResolvedValue({ data: { id: PROJECT_ID }, error: null });
    const projectEq = vi.fn(() => ({ maybeSingle: projectMaybeSingle }));
    const projectSelect = vi.fn(() => ({ eq: projectEq }));
    const row = {
      id: 'file-row', project_id: PROJECT_ID, name: file.name, type: file.type,
      size: file.size, storage_path: USER_ID + '/' + PROJECT_ID + '/spec.txt',
      created_at: '2026-11-30T00:00:00Z',
    };
    const single = vi.fn().mockResolvedValue({ data: row, error: null });
    const select = vi.fn(() => ({ single }));
    const insert = vi.fn(() => ({ select }));
    mocks.from.mockImplementation((table) => table === 'projects'
      ? { select: projectSelect }
      : { insert });
    mocks.upload.mockResolvedValue({ data: { path: row.storage_path }, error: null });

    await expect(addProjectFile(PROJECT_ID, file)).resolves.toMatchObject({
      id: 'file-row', storagePath: row.storage_path,
    });
    expect(mocks.storageFrom).toHaveBeenCalledWith(PROJECT_FILE_BUCKET);
    expect(mocks.upload).toHaveBeenCalledWith(
      expect.stringMatching(new RegExp('^' + USER_ID + '/' + PROJECT_ID + '/')),
      file,
      { contentType: 'text/plain', upsert: false },
    );
    const metadata = insert.mock.calls[0][0];
    expect(metadata).toMatchObject({
      project_id: PROJECT_ID, user_id: USER_ID, name: file.name,
    });
    const pathSegments = metadata.storage_path.split('/');
    expect(pathSegments[0]).toBe(USER_ID);
    expect(pathSegments[1]).toBe(PROJECT_ID);
    expect(pathSegments[2]).toContain('-spec.txt');
  });

  it('creates a signed download URL only for an owned project file', async () => {
    const row = { id: 'file-row', user_id: USER_ID, project_id: PROJECT_ID, storage_path: USER_ID + '/' + PROJECT_ID + '/spec.txt' };
    const maybeSingle = vi.fn().mockResolvedValue({ data: row, error: null });
    const eqProject = vi.fn(() => ({ maybeSingle }));
    const eqId = vi.fn(() => ({ eq: eqProject }));
    const select = vi.fn(() => ({ eq: eqId }));
    mocks.from.mockReturnValue({ select });
    mocks.createSignedUrl.mockResolvedValue({ data: { signedUrl: 'https://signed.example/project-file' }, error: null });

    await expect(getProjectFileUrl(PROJECT_ID, 'file-row', 120)).resolves.toBe('https://signed.example/project-file');
    expect(mocks.createSignedUrl).toHaveBeenCalledWith(row.storage_path, 120);
  });

  it('does not fall back to local demo projects when cloud is configured but signed out', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
    await expect(listProjects()).rejects.toThrow('Authentication required');
    expect(mocks.from).not.toHaveBeenCalled();
  });
});
));
  });

  it('creates a signed download URL only for an owned project file', async () => {
    const row = { id: 'file-row', user_id: USER_ID, project_id: PROJECT_ID, storage_path: USER_ID + '/' + PROJECT_ID + '/spec.txt' };
    const maybeSingle = vi.fn().mockResolvedValue({ data: row, error: null });
    const eqProject = vi.fn(() => ({ maybeSingle }));
    const eqId = vi.fn(() => ({ eq: eqProject }));
    const select = vi.fn(() => ({ eq: eqId }));
    mocks.from.mockReturnValue({ select });
    mocks.createSignedUrl.mockResolvedValue({ data: { signedUrl: 'https://signed.example/project-file' }, error: null });

    await expect(getProjectFileUrl(PROJECT_ID, 'file-row', 120)).resolves.toBe('https://signed.example/project-file');
    expect(mocks.createSignedUrl).toHaveBeenCalledWith(row.storage_path, 120);
  });

  it('does not fall back to local demo projects when cloud is configured but signed out', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
    await expect(listProjects()).rejects.toThrow('Authentication required');
    expect(mocks.from).not.toHaveBeenCalled();
  });
});
