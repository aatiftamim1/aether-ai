import { useOwner } from '../hooks/useOwner.js';

// Owner UI. NOT security (backend/RLS + has_owner enforce). No email/UUID. No secret.
export default function OwnerBadge() {
  const { status, isOwner, reason } = useOwner();
  if (status === 'loading') return <span className="badge" style={{ marginTop: 4 }}>Checking access…</span>;
  if (status === 'signed-out') return <span className="muted" style={{ fontSize: '.72rem' }}>Sign in to check access.</span>;
  if (status === 'error') return <span className="muted" style={{ fontSize: '.72rem', color: 'var(--danger,#ff7777)' }}>Couldn't verify access. {reason}</span>;
  if (!isOwner) return <span className="muted" style={{ fontSize: '.72rem' }}>Standard access.</span>;
  return <span className="badge-accent badge" style={{ marginTop: 4 }}>Owner</span>;
}
