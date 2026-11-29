-- ============================================================
-- AETHER AI — Project 3: Supabase schema + RLS for AETHER.
-- SELF-CONTAINED, ADDITIVE + IDEMPOTENT. **NOT APPLIED. REVIEW BEFORE RUNNING. NO CHANGE MADE.**
--
-- Target project ref: fjzdiezqninvwvbeulnf (PostgreSQL 17). Repo: aatiftamim1/aether-ai.
--
-- Naming / ordering / no duplicates (verified, not assumed):
--   * Target repo `aatiftamim1/aether-ai` has NO prior `supabase/migrations`. This is `0001`.
--   * Separate sibling `aether-ai-project3/supabase/migrations/0001_init.sql` is NOT in this
--     repo and is NOT applied; we do NOT assume it. We also do NOT recreate anything it has.
--   * Live database `fjzdiezqninvwvbeulnf`: public schema EMPTY, migrations [], no policies.
--   * On a FRESH empty public schema this migration alone creates everything required.
--   * If anything already exists, CREATE TABLE IF NOT EXISTS / ADD COLUMN IF NOT EXISTS /
--     DROP POLICY IF EXISTS / DO-guards make it safe; no duplicate tables/constraints.
--
-- ORDER: profiles -> user_settings -> projects -> agents -> conversations -> messages -> saved.
--   `projects` + `agents` are created BEFORE `conversations`
--   (conversations.project_id FK -> projects; conversations.agent_id FK -> agents).
--   `messages` after `conversations`; `saved` after `conversations`+`messages`.
--
-- Scope: chat history, user settings, projects, saved items (+ profiles).
-- ============================================================

begin;

-- ---------- profiles ----------
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url   text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------- user settings ----------
create table if not exists public.user_settings (
  user_id        uuid primary key references auth.users(id) on delete cascade,
  preferences    jsonb   not null default '{}'::jsonb,
  memory_enabled boolean not null default true,
  theme          text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- ---------- projects (BEFORE conversations) ----------
create table if not exists public.projects (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  name         text not null,
  instructions text,
  notes        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------- project file metadata ----------
create table if not exists public.project_files (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  name       text not null,
  type       text,
  size       bigint not null default 0 check (size >= 0),
  created_at timestamptz not null default now()
);

-- ---------- AI agents (user-owned; conversations.agent_id -> agents) ----------
create table if not exists public.agents (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  name           text not null,
  avatar         text,
  personality    text,
  instructions   text,
  model          text,
  voice          text,
  memory_enabled boolean not null default true,
  tools          jsonb not null default '[]'::jsonb,
  is_default     boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- ---------- chat history: conversations (AFTER projects + agents) ----------
create table if not exists public.conversations (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  title      text not null default 'New Chat',
  agent_id   uuid references public.agents(id) on delete set null,     -- agents created above
  project_id uuid references public.projects(id) on delete set null,   -- projects created above
  folder     text,
  pinned     boolean not null default false,
  archived   boolean not null default false,
  temporary  boolean not null default false,                            -- temporary chats not persisted
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- ============================================================
-- EXISTING-TABLE FALLBACK (only if `conversations` already existed).
-- `alter ... add column` can't add NOT NULL on a non-empty table; it adds NULLABLE.
-- SAFE NULL HANDLING + NOT NULL VALIDATION (do NOT guess-assign user_id!):
--   1) ADD (nullable):  alter table public.conversations add column if not exists user_id uuid references auth.users(id) on delete cascade;
--   2) INSPECT NULLS:   select count(*) from public.conversations where user_id is null;   -- must be 0
--   3) RECONCILE NULLs MANUALLY with the real owner; **DO NOT guess.**
--        - map to a verified auth.users id by real evidence, OR
--        - quarantine/move rows to a separate table, OR remove ONLY with explicit approval. Never invent user_id.
--   4) VALIDATE + SET NOT NULL (only when count=0):
--        alter table public.conversations alter column user_id set not null;
-- On a FRESH empty DB this is unnecessary: `user_id uuid not null` is created NOT NULL.
-- The statements below are SAFE no-ops on a fresh table created above.
-- ============================================================
alter table public.conversations add column if not exists project_id uuid references public.projects(id) on delete set null;
alter table public.conversations add column if not exists agent_id   uuid references public.agents(id) on delete set null;
alter table public.conversations add column if not exists pinned     boolean not null default false;
alter table public.conversations add column if not exists archived   boolean not null default false;
alter table public.conversations add column if not exists temporary  boolean not null default false;
-- fresh table already has `user_id NOT NULL`; existing fallback adds nullable then validate (see steps above):
alter table public.conversations add column if not exists user_id uuid references auth.users(id) on delete cascade;  -- nullable; reconcile NULLs; then:
-- alter table public.conversations alter column user_id set not null;   -- run ONLY after NULL reconciliation

-- ---------- chat history: messages (AFTER conversations) ----------
create table if not exists public.messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id         uuid not null references auth.users(id) on delete cascade,
  role            text not null check (role in ('user','assistant','system')),
  content         text not null default '',
  attachments     jsonb not null default '[]'::jsonb,
  saved           boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
-- existing `messages` without `user_id`: adds NULLABLE; reconcile NULLs (no guessing) then `set not null`.
-- on fresh DB `user_id uuid not null` is created NOT NULL. See conversations note above.
alter table public.messages add column if not exists user_id uuid references auth.users(id) on delete cascade;
-- alter table public.messages alter column user_id set not null;   -- run ONLY after NULL reconciliation

-- ---------- saved items (AFTER conversations + messages) ----------
create table if not exists public.saved (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete cascade,
  message_id      uuid references public.messages(id) on delete cascade,
  content         text,
  title           text,
  created_at      timestamptz not null default now()
);

-- ---------- timestamps trigger ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

do $$
declare t text;
begin
  foreach t in array array['profiles','user_settings','projects','agents','conversations','messages'] loop
    execute format('drop trigger if exists trg_set_updated_at on public.%I', t);
    execute format('create trigger trg_set_updated_at before update on public.%I
                    for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- ---------- indexes ----------
create index if not exists idx_projects_user             on public.projects(user_id);
create index if not exists idx_agents_user              on public.agents(user_id);
create index if not exists idx_conversations_agent       on public.conversations(agent_id);
create index if not exists idx_conversations_user        on public.conversations(user_id);
create index if not exists idx_conversations_user_upd    on public.conversations(user_id, updated_at desc);
create index if not exists idx_conversations_project     on public.conversations(project_id);
create index if not exists idx_messages_conversation     on public.messages(conversation_id);
create index if not exists idx_messages_user             on public.messages(user_id);
create index if not exists idx_messages_conv_created     on public.messages(conversation_id, created_at);
create index if not exists idx_saved_user                on public.saved(user_id);
create index if not exists idx_saved_conversation        on public.saved(conversation_id);
create index if not exists idx_saved_message             on public.saved(message_id);

-- ============================================================
-- ROW LEVEL SECURITY — authenticated users can access ONLY their own rows.
-- ============================================================

alter table public.profiles      enable row level security;
alter table public.user_settings enable row level security;
alter table public.projects      enable row level security;
alter table public.project_files enable row level security;
alter table public.agents        enable row level security;
alter table public.conversations enable row level security;
alter table public.messages      enable row level security;
alter table public.saved         enable row level security;

drop policy if exists profiles_owner on public.profiles;
create policy profiles_owner on public.profiles
  for all to authenticated using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists user_settings_owner on public.user_settings;
create policy user_settings_owner on public.user_settings
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists projects_owner on public.projects;
create policy projects_owner on public.projects
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists project_files_owner on public.project_files;
create policy project_files_owner on public.project_files
  for all to authenticated
  using (
    auth.uid() = user_id
    and exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid())
  )
  with check (
    auth.uid() = user_id
    and exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid())
  );

drop policy if exists agents_owner on public.agents;
create policy agents_owner on public.agents
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists conversations_owner on public.conversations;
create policy conversations_owner on public.conversations
  for all to authenticated
  using (
    auth.uid() = user_id
    and (project_id is null or exists (
      select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid()
    ))
    and (agent_id is null or exists (
      select 1 from public.agents a where a.id = agent_id and a.user_id = auth.uid()
    ))
  )
  with check (
    auth.uid() = user_id
    and (project_id is null or exists (
      select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid()
    ))
    and (agent_id is null or exists (
      select 1 from public.agents a where a.id = agent_id and a.user_id = auth.uid()
    ))
  );

drop policy if exists messages_owner on public.messages;
create policy messages_owner on public.messages
  for all to authenticated
  using (
    auth.uid() = user_id
    and auth.uid() = (select c.user_id from public.conversations c where c.id = conversation_id)
  )
  with check (
    auth.uid() = user_id
    and auth.uid() = (select c.user_id from public.conversations c where c.id = conversation_id)
  );

drop policy if exists saved_owner on public.saved;
create policy saved_owner on public.saved
  for all to authenticated
  using (
    auth.uid() = user_id
    and (conversation_id is null or exists (
      select 1 from public.conversations c where c.id = conversation_id and c.user_id = auth.uid()
    ))
    and (message_id is null or exists (
      select 1 from public.messages m where m.id = message_id and m.user_id = auth.uid()
    ))
  )
  with check (
    auth.uid() = user_id
    and (conversation_id is null or exists (
      select 1 from public.conversations c where c.id = conversation_id and c.user_id = auth.uid()
    ))
    and (message_id is null or exists (
      select 1 from public.messages m where m.id = message_id and m.user_id = auth.uid()
    ))
  );

-- ---------- per-user chat rate limit ----------
create table if not exists public.chat_rate_limits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0 check (request_count >= 0)
);
alter table public.chat_rate_limits enable row level security;
drop policy if exists chat_rate_limits_owner on public.chat_rate_limits;
create policy chat_rate_limits_owner on public.chat_rate_limits
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Atomically allow at most 12 chat requests per authenticated user per minute.
-- SECURITY INVOKER is intentional: the caller's RLS policy remains in force.
create or replace function public.consume_chat_quota()
returns boolean
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_user_id uuid;
  v_count integer;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    return false;
  end if;

  insert into public.chat_rate_limits (user_id, window_started_at, request_count)
  values (v_user_id, now(), 1)
  on conflict (user_id) do update
  set
    window_started_at = case
      when public.chat_rate_limits.window_started_at <= now() - interval '1 minute' then now()
      else public.chat_rate_limits.window_started_at
    end,
    request_count = case
      when public.chat_rate_limits.window_started_at <= now() - interval '1 minute' then 1
      else public.chat_rate_limits.request_count + 1
    end
  returning request_count into v_count;

  return v_count <= 12;
end;
$function$;

revoke all on function public.consume_chat_quota() from public, anon;
grant execute on function public.consume_chat_quota() to authenticated;

-- Supabase no longer automatically exposes newly-created public tables to the
-- Data API on new projects. Explicit table privileges are required in addition
-- to RLS; RLS remains the row-level authorization boundary.
grant usage on schema public to authenticated;
grant select, insert, update, delete on table
  public.profiles,
  public.user_settings,
  public.projects,
  public.project_files,
  public.agents,
  public.conversations,
  public.messages,
  public.saved
to authenticated;
grant select, insert, update on table public.chat_rate_limits to authenticated;


commit;
