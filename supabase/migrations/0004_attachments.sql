-- AETHER AI — attachments + private storage. **PREPARED, NOT APPLIED. NEEDS REVIEW + EXPLICIT APPROVAL.**
-- No production change; no bucket created; no data. NOT disabling RLS/JWT. NOT applying.
begin;

create table if not exists public.attachments (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete cascade,
  message_id     uuid references public.messages(id) on delete cascade,
  storage_path   text not null,
  name           text not null,
  type           text,
  size           bigint not null default 0,
  created_at     timestamptz not null default now()
);
alter table public.attachments enable row level security;
drop policy if exists attachments_owner on public.attachments;
create policy attachments_owner on public.attachments
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create index if not exists idx_attachments_user on public.attachments(user_id);
create index if not exists idx_attachments_conversation on public.attachments(conversation_id);

-- Private bucket; enforce the same 10 MB ceiling as the client upload validator.
insert into storage.buckets (id, name, public, file_size_limit)
values ('attachments', 'attachments', false, 10485760)
on conflict (id) do update
set name = excluded.name, public = false, file_size_limit = excluded.file_size_limit;

-- Storage RLS on storage.objects for `attachments` bucket; ownership = first path segment = auth.uid()
drop policy if exists attachments_obj_read on storage.objects;
create policy attachments_obj_read on storage.objects
  for select to authenticated
  using (bucket_id = 'attachments' and (select auth.uid())::text = (storage.foldername(name))[1]);

drop policy if exists attachments_obj_insert on storage.objects;
create policy attachments_obj_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'attachments' and (select auth.uid())::text = (storage.foldername(name))[1]);

drop policy if exists attachments_obj_update on storage.objects;
create policy attachments_obj_update on storage.objects
  for update to authenticated
  using (bucket_id = 'attachments' and (select auth.uid())::text = (storage.foldername(name))[1])
  with check (bucket_id = 'attachments' and (select auth.uid())::text = (storage.foldername(name))[1]);

drop policy if exists attachments_obj_delete on storage.objects;
create policy attachments_obj_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'attachments' and (select auth.uid())::text = (storage.foldername(name))[1]);

-- Explicit Data API privileges are required in addition to RLS on newly-created public tables.
grant select, insert, update, delete on table public.attachments to authenticated;

commit;
