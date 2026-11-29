-- AETHER AI user-managed Memory persistence.
-- PREPARED ONLY: do not apply until reviewed and explicitly approved.
-- Memory content is private, user-owned, and only retrieved when memory_enabled is true.
begin;

create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 1000),
  category text not null default 'preference'
    check (category in ('preference','project','workflow','other')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.memories enable row level security;
drop policy if exists memories_owner on public.memories;
create policy memories_owner on public.memories
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop trigger if exists trg_memories_set_updated_at on public.memories;
create trigger trg_memories_set_updated_at
  before update on public.memories
  for each row execute function public.set_updated_at();

create index if not exists idx_memories_user_active_created
  on public.memories(user_id, active, created_at desc);

grant select, insert, update, delete on table public.memories to authenticated;

commit;
