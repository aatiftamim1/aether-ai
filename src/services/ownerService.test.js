import { describe, it, expect, vi, beforeEach } from 'vitest';

// mock supabase; no secrets; no real DB; no rendered test.
const getSession = vi.fn();
const rpc = vi.fn();
vi.mock('./supabase.js', () => ({
  supabase: { auth: { getSession: (...a) => getSession(...a) }, rpc: (...a) => rpc(...a) },
  supabaseConfigured: () => true,
}));

const { resolveOwner, isOwner } = await import('./ownerService.js');

describe('ownerService', () => {
  beforeEach(() => { getSession.mockReset(); rpc.mockReset(); });

  it('signed-out -> not authenticated, not owner', async () => {
    getSession.mockResolvedValue({ data: { session: null } });
    const r = await resolveOwner();
    expect(r.isOwner).toBe(false); expect(r.ok).toBe(false); expect(r.reason).toBe('not authenticated');
    expect(rpc).not.toHaveBeenCalled(); // no RPC call without token
  });

  it('non-owner (has_owner=false) -> not owner', async () => {
    getSession.mockResolvedValue({ data: { session: { access_token: 'tok' } } });
    rpc.mockResolvedValue({ data: false, error: null });
    expect(await isOwner()).toBe(false);
    expect(rpc).toHaveBeenCalledWith('has_owner'); // server-side check; no email/UUID
  });

  it('owner (has_owner=true) -> owner', async () => {
    getSession.mockResolvedValue({ data: { session: { access_token: 'tok' } } });
    rpc.mockResolvedValue({ data: true, error: null });
    expect(await isOwner()).toBe(true);
  });

  it('RPC error / permission denied -> safe not owner', async () => {
    getSession.mockResolvedValue({ data: { session: { access_token: 'tok' } } });
    rpc.mockResolvedValue({ data: null, error: { message: 'permission denied for function has_owner' } });
    const r = await resolveOwner();
    expect(r.ok).toBe(false); expect(r.isOwner).toBe(false);
  });

  it('not-authenticated token missing -> no RPC', async () => {
    getSession.mockResolvedValue({ data: { session: { access_token: '' } } });
    expect(await isOwner()).toBe(false); expect(rpc).not.toHaveBeenCalled();
  });

  it('session restoration error -> safe not owner, no RPC', async () => {
    getSession.mockResolvedValue({ data: { session: null }, error: { message: 'refresh token expired' } });
    const r = await resolveOwner();
    expect(r.ok).toBe(false); expect(r.isOwner).toBe(false); expect(r.reason).toContain('session error');
    expect(rpc).not.toHaveBeenCalled();
  });
});
