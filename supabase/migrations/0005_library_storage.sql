-- AETHER AI Library private storage (Project 3).
-- PREPARED ONLY: do not apply until reviewed and explicitly approved.
-- Files are private and owned by auth.uid(); storage paths begin with user UUID.
begin;

create table if not exists public.library_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  type text,
  size bigint not null default 0 check (size >= 0),
  folder text not null default 'General',
  kind text not null default 'file' check (kind in ('file','image','prompt','asset')),
  storage_path text not null unique,
  created_at timestamptz not null default now()
);

alter table public.library_items enable row level security;
drop policy if exists library_items_owner on public.library_items;
create policy library_items_owner on public.library_items
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create index if not exists idx_library_items_user_created
  on public.library_items(user_id, created_at desc);
create index if not exists idx_library_items_user_folder
  on public.library_items(user_id, folder);

insert into storage.buckets (id, name, public, file_size_limit)
values ('library-files', 'library-files', false, 20971520)
on conflict (id) do update
set name = excluded.name, public = false, file_size_limit = excluded.file_size_limit;

drop policy if exists library_files_obj_read on storage.objects;
create policy library_files_obj_read on storage.objects
  for select to authenticated
  using (bucket_id = 'library-files' and (select auth.uid())::text = (storage.foldername(name))[1]);

drop policy if exists library_files_obj_insert on storage.objects;
create policy library_files_obj_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'library-files' and (select auth.uid())::text = (storage.foldername(name))[1]);

drop policy if exists library_files_obj_update on storage.objects;
create policy library_files_obj_update on storage.objects
  for update to authenticated
  using (bucket_id = 'library-files' and (select auth.uid())::text = (storage.foldername(name))[1])
  with check (bucket_id = 'library-files' and (select auth.uid())::text = (storage.foldername(name))[1]);

drop policy if exists library_files_obj_delete on storage.objects;
create policy library_files_obj_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'library-files' and (select auth.uid())::text = (storage.foldername(name))[1]);

grant select, insert, delete on table public.library_items to authenticated;

commit;
