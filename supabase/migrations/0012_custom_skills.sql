-- Custom skills storage (prepared; apply via Supabase SQL editor or CLI).
-- Built-in skills are shipped as src/skills/*/SKILL.md and bundled at build time.
-- This table stores user-created or admin-uploaded custom skills for future use.

create table if not exists public.custom_skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text not null,
  content text not null,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.custom_skills enable row level security;

create policy "custom_skills_owner" on public.custom_skills
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create index if not exists idx_custom_skills_user on public.custom_skills(user_id);
create index if not exists idx_custom_skills_enabled on public.custom_skills(enabled) where enabled = true;

-- New public tables are not exposed to the Data API automatically; RLS still
-- scopes every row to its owner.
grant select, insert, update, delete on table public.custom_skills to authenticated;
