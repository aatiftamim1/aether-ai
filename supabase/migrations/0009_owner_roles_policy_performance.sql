-- AETHER AI owner_roles RLS policy and FK-index optimization.
-- PREPARED ONLY: do not apply until reviewed and explicitly approved.
-- Replaces two permissive SELECT policies with one equivalent policy and indexes
-- the nullable granted_by foreign key for efficient auth.users delete/set-null.
begin;

drop policy if exists owner_roles_self_read on public.owner_roles;
drop policy if exists owner_roles_owner_read on public.owner_roles;
drop policy if exists owner_roles_select on public.owner_roles;

create policy owner_roles_select
  on public.owner_roles
  for select to authenticated
  using (
    ((select auth.uid()) = user_id)
    or (select public.has_owner())
  );

create index if not exists idx_owner_roles_granted_by
  on public.owner_roles (granted_by);

commit;
