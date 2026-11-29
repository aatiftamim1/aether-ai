-- AETHER AI owner-role foundation.
-- Owner accounts are resolved from verified auth.users emails at migration time;
-- UUIDs are never hardcoded into client code or this migration.
-- Owner-role writes remain server/service-role only. Owners do not get blanket
-- access to other users' private application data.

begin;

create table if not exists public.owner_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'admin')),
  granted_at timestamptz not null default pg_catalog.now(),
  granted_by uuid references auth.users(id) on delete set null
);

alter table public.owner_roles enable row level security;

grant usage on schema public to authenticated;
grant select on public.owner_roles to authenticated;

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.owner_roles r
    where r.user_id = (select auth.uid())
      and r.role in ('owner', 'admin')
  );
$function$;

create or replace function public.has_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select public.is_owner();
$function$;

-- SECURITY DEFINER functions are intentionally boolean-only, schema-qualified,
-- have an empty search_path, and are not executable by anon/PUBLIC.
revoke all on function public.is_owner() from public, anon;
revoke all on function public.has_owner() from public, anon;
grant execute on function public.is_owner() to authenticated;
grant execute on function public.has_owner() to authenticated;

drop policy if exists owner_roles_self_read on public.owner_roles;
create policy owner_roles_self_read
  on public.owner_roles
  for select to authenticated
  using ((select auth.uid()) = user_id);

-- This calls SECURITY DEFINER has_owner(), whose owner-role lookup bypasses
-- owner_roles RLS, preventing recursive policy evaluation. It reveals role
-- metadata only; it does not grant access to private user content.
drop policy if exists owner_roles_owner_read on public.owner_roles;
create policy owner_roles_owner_read
  on public.owner_roles
  for select to authenticated
  using ((select public.has_owner()));

-- No authenticated INSERT/UPDATE/DELETE policy: role assignment is server-only.

do $seed$
declare
  verified_owner_count integer;
begin
  select count(*) into verified_owner_count
  from auth.users
  where lower(email) in ('aatifjaan58@gmail.com', 'rrooxa6@gmail.com')
    and email_confirmed_at is not null;

  if verified_owner_count <> 2 then
    raise exception 'Expected both specified owner accounts to exist and be email-verified; found %', verified_owner_count;
  end if;

  insert into public.owner_roles (user_id, role)
  select u.id, 'owner'
  from auth.users u
  where lower(u.email) in ('aatifjaan58@gmail.com', 'rrooxa6@gmail.com')
    and u.email_confirmed_at is not null
  on conflict (user_id) do update
    set role = excluded.role;
end;
$seed$;

commit;
