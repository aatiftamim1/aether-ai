import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  loadJSON: vi.fn(() => []),
  uid: vi.fn(),
}));

vi.mock('./supabase.js', () => ({
  supabase: { auth: { getUser: (...args) => mocks.getUser(...args) } },
  supabaseConfigured: () => false, // force local/transient path; no real backend
}));

vi.mock('./storage.js', () => ({
  loadJSON: (...args) => mocks.loadJSON(...args),
  saveJSON: vi.fn(),
  uid: (...args) => mocks.uid(...args),
}));

const { createConversation, addMessage } = await import('./chatService.js');

describe('chatService exact message id (transient/local)', () => {
  beforeEach(() => {
    mocks.getUser.mockReset();
    mocks.loadJSON.mockReset();
    mocks.uid.mockReset();
    mocks.loadJSON.mockReturnValue([]);
  });

  it('addMessage returns exact lastAddedMessage.id and appends same id (duplicate content safe)', async () => {
    mocks.uid.mockReturnValue('msg-exact-1');
    const conv = await createConversation({ title: 't', temporary: true });
    expect(conv.id).toBeTruthy();
    const updated = await addMessage(conv.id, { role: 'user', content: 'duplicate text' });
    expect(updated.lastAddedMessage.id).toBe('msg-exact-1');
    expect(updated.messages[updated.messages.length - 1].id).toBe('msg-exact-1');
    expect(updated.lastAddedMessage.id).not.toBe(undefined);
    // duplicate content appended still exact
    mocks.uid.mockReturnValue('msg-exact-2');
    const updated2 = await addMessage(conv.id, { role: 'user', content: 'duplicate text' });
    expect(updated2.lastAddedMessage.id).toBe('msg-exact-2');
    expect(updated2.messages[updated2.messages.length - 1].id).toBe('msg-exact-2');
  });

  it('addMessage local returns exact lastAddedMessage.id', async () => {
    mocks.loadJSON.mockReturnValue([{ id: 'c1', title: 'x', pinned: false, archived: false, folder: null, createdAt: 1, updatedAt: 1, messages: [] }]);
    mocks.uid.mockReturnValue('msg-local-1');
    const updated = await addMessage('c1', { role: 'user', content: 'hi' });
    expect(updated.lastAddedMessage.id).toBe('msg-local-1');
    expect(updated.messages[updated.messages.length - 1].id).toBe('msg-local-1');
  });
});
