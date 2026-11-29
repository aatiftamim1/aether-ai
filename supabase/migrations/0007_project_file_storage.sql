-- AETHER AI project file content storage.
-- PREPARED ONLY: do not apply until reviewed and explicitly approved.
-- Existing project_files rows remain valid with NULL storage_path.
begin;

alter table public.project_files
  add column if not exists storage_path text;

insert into storage.buckets (id, name, public, file_size_limit)
values ('project-files', 'project-files', false, 20971520)
on conflict (id) do update
set name = excluded.name, public = false, file_size_limit = excluded.file_size_limit;

drop policy if exists project_files_obj_read on storage.objects;
create policy project_files_obj_read on storage.objects
  for select to authenticated
  using (bucket_id = 'project-files' and (select auth.uid())::text = (storage.foldername(name))[1]);

drop policy if exists project_files_obj_insert on storage.objects;
create policy project_files_obj_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'project-files' and (select auth.uid())::text = (storage.foldername(name))[1]);

drop policy if exists project_files_obj_update on storage.objects;
create policy project_files_obj_update on storage.objects
  for update to authenticated
  using (bucket_id = 'project-files' and (select auth.uid())::text = (storage.foldername(name))[1])
  with check (bucket_id = 'project-files' and (select auth.uid())::text = (storage.foldername(name))[1]);

drop policy if exists project_files_obj_delete on storage.objects;
create policy project_files_obj_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'project-files' and (select auth.uid())::text = (storage.foldername(name))[1]);

commit;
