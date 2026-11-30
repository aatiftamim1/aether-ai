import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  from: vi.fn(),
}));

vi.mock('./supabase.js', () => ({
  supabase: { auth: { getUser: (...a) => mocks.getUser(...a) }, from: (...a) => mocks.from(...a) },
  supabaseConfigured: () => true,
}));

const { linkAttachmentToMessage } = await import('./attachmentService.js');

function makeChain(result) {
  const chain = { select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn(), update: vi.fn() };
  chain.select.mockReturnValue(chain);
  chain.eq.mockReturnValue(chain);
  chain.update.mockReturnValue(chain);
  chain.maybeSingle.mockResolvedValue(result);
  return chain;
}

describe('linkAttachmentToMessage', () => {
  beforeEach(() => mocks.getUser.mockReset());

  it('requires authenticated user', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null } });
    await expect(linkAttachmentToMessage('a', 'm')).rejects.toThrow();
  });

  it('rejects when message missing', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    const msgChain = makeChain({ data: null });
    const attChain = makeChain({ data: { id: 'a', user_id: 'u1', conversation_id: 'c1' } });
    mocks.from.mockImplementation((t) => (t === 'messages' ? msgChain : attChain));
    await expect(linkAttachmentToMessage('a', 'm')).rejects.toThrow();
  });

  it('rejects when attachment missing', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    const msgChain = makeChain({ data: { id: 'm', user_id: 'u1', conversation_id: 'c1' } });
    const attChain = makeChain({ data: null });
    mocks.from.mockImplementation((t) => (t === 'messages' ? msgChain : attChain));
    await expect(linkAttachmentToMessage('a', 'm')).rejects.toThrow();
  });

  it('rejects missing attachmentId', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    await expect(linkAttachmentToMessage(null, 'm')).rejects.toThrow();
  });

  it('rejects missing messageId', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    await expect(linkAttachmentToMessage('a', null)).rejects.toThrow();
  });

  it('links owned attachment to owned message', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    const msgChain = makeChain({ data: { id: 'm', user_id: 'u1', conversation_id: 'c1' } });
    const attChain = makeChain({ data: { id: 'a', user_id: 'u1', conversation_id: 'c1' } });
    attChain.update.mockReturnValue(attChain);
    attChain.eq.mockReturnValue(attChain);
    attChain.maybeSingle.mockResolvedValueOnce({ data: { id: 'm', user_id: 'u1', conversation_id: 'c1' } }).mockResolvedValueOnce({ data: { id: 'a', user_id: 'u1' } });
    mocks.from.mockImplementation((t) => (t === 'messages' ? msgChain : attChain));
    // stub update chain (id + owner filter)
    const updateSecond = { eq: vi.fn().mockResolvedValue({ error: null }) };
    const updateFirst = { eq: vi.fn().mockReturnValue(updateSecond) };
    attChain.update.mockReturnValue(updateFirst);
    await expect(linkAttachmentToMessage('a', 'm')).resolves.toBeUndefined();
  });
});
