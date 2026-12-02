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

const ATTACHMENT_ID = '11111111-1111-4111-8111-111111111111';
const MESSAGE_ID = '22222222-2222-4222-8222-222222222222';

function makeChain(result) {
  const chain = { select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn(), update: vi.fn() };
  chain.select.mockReturnValue(chain);
  chain.eq.mockReturnValue(chain);
  chain.update.mockReturnValue(chain);
  chain.maybeSingle.mockResolvedValue(result);
  return chain;
}

describe('linkAttachmentToMessage', () => {
  beforeEach(() => {
    mocks.getUser.mockReset();
    mocks.from.mockReset();
  });

  it('requires authenticated user', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null } });
    await expect(linkAttachmentToMessage(ATTACHMENT_ID, MESSAGE_ID)).rejects.toThrow();
  });

  it('skips DB linking for temporary/local non-UUID ids', async () => {
    await expect(linkAttachmentToMessage('local-attachment', 'msg-local-1')).resolves.toBeUndefined();
    expect(mocks.getUser).not.toHaveBeenCalled();
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it('rejects when message missing', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    const msgChain = makeChain({ data: null });
    const attChain = makeChain({ data: { id: ATTACHMENT_ID, user_id: 'u1', conversation_id: 'c1' } });
    mocks.from.mockImplementation((t) => (t === 'messages' ? msgChain : attChain));
    await expect(linkAttachmentToMessage(ATTACHMENT_ID, MESSAGE_ID)).rejects.toThrow();
  });

  it('rejects when attachment missing', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    const msgChain = makeChain({ data: { id: MESSAGE_ID, user_id: 'u1', conversation_id: 'c1' } });
    const attChain = makeChain({ data: null });
    mocks.from.mockImplementation((t) => (t === 'messages' ? msgChain : attChain));
    await expect(linkAttachmentToMessage(ATTACHMENT_ID, MESSAGE_ID)).rejects.toThrow();
  });

  it('rejects missing attachmentId', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    await expect(linkAttachmentToMessage(null, MESSAGE_ID)).rejects.toThrow();
  });

  it('rejects missing messageId', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    await expect(linkAttachmentToMessage(ATTACHMENT_ID, null)).rejects.toThrow();
  });

  it('links owned attachment to owned message', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    const msgChain = makeChain({ data: { id: MESSAGE_ID, user_id: 'u1', conversation_id: 'c1' } });
    const attChain = makeChain({ data: { id: ATTACHMENT_ID, user_id: 'u1', conversation_id: 'c1' } });
    const updateSecond = { eq: vi.fn().mockResolvedValue({ error: null }) };
    const updateFirst = { eq: vi.fn().mockReturnValue(updateSecond) };
    attChain.update.mockReturnValue(updateFirst);
    mocks.from.mockImplementation((t) => (t === 'messages' ? msgChain : attChain));
    await expect(linkAttachmentToMessage(ATTACHMENT_ID, MESSAGE_ID)).resolves.toBeUndefined();
  });
});
