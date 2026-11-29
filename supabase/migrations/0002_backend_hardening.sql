-- AETHER AI — follow-up hardening for the initial schema.
-- Safe to re-run: replaces policies/functions and creates missing indexes only.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $fn$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$fn$;

drop policy if exists profiles_owner on public.profiles;
create policy profiles_owner on public.profiles
  for all to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists user_settings_owner on public.user_settings;
create policy user_settings_owner on public.user_settings
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists projects_owner on public.projects;
create policy projects_owner on public.projects
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists project_files_owner on public.project_files;
create policy project_files_owner on public.project_files
  for all to authenticated
  using (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.projects p
      where p.id = project_id and p.user_id = (select auth.uid())
    )
  )
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.projects p
      where p.id = project_id and p.user_id = (select auth.uid())
    )
  );

drop policy if exists agents_owner on public.agents;
create policy agents_owner on public.agents
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists conversations_owner on public.conversations;
create policy conversations_owner on public.conversations
  for all to authenticated
  using (
    (select auth.uid()) = user_id
    and (project_id is null or exists (
      select 1 from public.projects p
      where p.id = project_id and p.user_id = (select auth.uid())
    ))
    and (agent_id is null or exists (
      select 1 from public.agents a
      where a.id = agent_id and a.user_id = (select auth.uid())
    ))
  )
  with check (
    (select auth.uid()) = user_id
    and (project_id is null or exists (
      select 1 from public.projects p
      where p.id = project_id and p.user_id = (select auth.uid())
    ))
    and (agent_id is null or exists (
      select 1 from public.agents a
      where a.id = agent_id and a.user_id = (select auth.uid())
    ))
  );

drop policy if exists messages_owner on public.messages;
create policy messages_owner on public.messages
  for all to authenticated
  using (
    (select auth.uid()) = user_id
    and (select auth.uid()) = (select c.user_id from public.conversations c where c.id = conversation_id)
  )
  with check (
    (select auth.uid()) = user_id
    and (select auth.uid()) = (select c.user_id from public.conversations c where c.id = conversation_id)
  );

drop policy if exists saved_owner on public.saved;
create policy saved_owner on public.saved
  for all to authenticated
  using (
    (select auth.uid()) = user_id
    and (conversation_id is null or exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.user_id = (select auth.uid())
    ))
    and (message_id is null or exists (
      select 1 from public.messages m
      where m.id = message_id and m.user_id = (select auth.uid())
    ))
  )
  with check (
    (select auth.uid()) = user_id
    and (conversation_id is null or exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.user_id = (select auth.uid())
    ))
    and (message_id is null or exists (
      select 1 from public.messages m
      where m.id = message_id and m.user_id = (select auth.uid())
    ))
  );

drop policy if exists chat_rate_limits_owner on public.chat_rate_limits;
create policy chat_rate_limits_owner on public.chat_rate_limits
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create index if not exists idx_project_files_project on public.project_files(project_id);
create index if not exists idx_project_files_user on public.project_files(user_id);
