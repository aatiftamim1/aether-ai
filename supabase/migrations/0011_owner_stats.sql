-- Owner-only aggregate stats.
-- Requires migration 0003 (owner_roles + has_owner). Apply via Supabase SQL editor or CLI.
-- The function is SECURITY DEFINER and returns NULL for non-owners, so it never
-- exposes counts to regular users. Grant execute to authenticated only.

create or replace function public.owner_stats()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_is_owner boolean;
  v_result jsonb;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    return null;
  end if;

  select public.has_owner() into v_is_owner;
  if not coalesce(v_is_owner, false) then
    return null;
  end if;

  select jsonb_build_object(
    'users', (select count(*) from auth.users),
    'conversations', (select count(*) from public.conversations),
    'messages', (select count(*) from public.messages),
    'attachments', (select count(*) from public.attachments),
    'library_items', (select count(*) from public.library_items),
    'projects', (select count(*) from public.projects),
    'project_files', (select count(*) from public.project_files),
    'memories', (select count(*) from public.memories),
    'agents', (select count(*) from public.agents),
    'saved', (select count(*) from public.saved),
    'profiles', (select count(*) from public.profiles)
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.owner_stats() from public;
grant execute on function public.owner_stats() to authenticated;
