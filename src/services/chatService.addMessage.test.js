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

import { updateConversation, updateMessage, deleteMessage } from './chatService.js';

describe('chatService transient update/delete (no fake)', () => {
  beforeEach(() => { mocks.getUser.mockReset(); mocks.loadJSON.mockReset(); mocks.uid.mockReset(); mocks.loadJSON.mockReturnValue([]); });

  it('updateConversation transient returns correct conversation (not lastAddedMessage)', async () => {
    mocks.uid.mockReturnValue('c1');
    const conv = await createConversation({ title: 't', temporary: true });
    const updated = await updateConversation(conv.id, { title: 'renamed' });
    expect(updated.title).toBe('renamed');
    expect(updated.lastAddedMessage).toBeUndefined();
  });

  it('updateMessage transient returns correct conversation', async () => {
    mocks.uid.mockReturnValue('c2');
    const conv = await createConversation({ title: 't', temporary: true });
    await addMessage(conv.id, { role: 'user', content: 'hi' });
    const updated = await updateMessage(conv.id, 'msg-1', { content: 'edited' });
    expect(updated).toBeTruthy();
    expect(updated.lastAddedMessage).toBeUndefined();
  });

  it('deleteMessage transient returns correct conversation', async () => {
    mocks.uid.mockReturnValue('c3');
    const conv = await createConversation({ title: 't', temporary: true });
    const added = await addMessage(conv.id, { role: 'user', content: 'hi' });
    const msgId = added.lastAddedMessage.id;
    const updated = await deleteMessage(conv.id, msgId);
    expect(updated.messages.some((m) => m.id === msgId)).toBe(false);
    expect(updated.lastAddedMessage).toBeUndefined();
  });
});


describe('attachment metadata persistence safety', () => {
  beforeEach(() => {
    mocks.getUser.mockReset();
    mocks.loadJSON.mockReset();
    mocks.uid.mockReset();
    mocks.loadJSON.mockReturnValue([]);
  });

  it('keeps only metadata and never stores inline image bytes or extracted text', async () => {
    mocks.uid.mockReturnValueOnce('chat-attachment-safe').mockReturnValueOnce('msg-attachment-safe');
    const conv = await createConversation({ title: 'attachment safety', temporary: true });
    const richAttachment = {
      id: 'att-1', name: 'photo.png', type: 'image/png', size: 123,
      storage_path: 'user-id/chat/photo.png',
      dataUrl: 'data:image/png;base64,PRIVATE_BYTES',
      text: 'PRIVATE_EXTRACTED_FILE_TEXT',
    };

    const updated = await addMessage(conv.id, {
      role: 'user', content: 'inspect this', attachments: [richAttachment],
    });
    const saved = updated.messages[0].attachments[0];
    expect(saved).toEqual({
      id: 'att-1', name: 'photo.png', type: 'image/png', size: 123,
      storage_path: 'user-id/chat/photo.png',
    });
    expect(JSON.stringify(updated)).not.toContain('PRIVATE_BYTES');
    expect(JSON.stringify(updated)).not.toContain('PRIVATE_EXTRACTED_FILE_TEXT');
  });
});
