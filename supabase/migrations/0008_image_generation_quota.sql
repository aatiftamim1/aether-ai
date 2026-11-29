-- AETHER AI Image Studio rate limiting.
-- PREPARED ONLY: do not apply until reviewed and explicitly approved.
-- Enforces 5 image-generation requests per authenticated user per rolling 24-hour window.
begin;

create table if not exists public.image_generation_rate_limits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0 check (request_count >= 0)
);

alter table public.image_generation_rate_limits enable row level security;
drop policy if exists image_generation_rate_limits_owner on public.image_generation_rate_limits;
create policy image_generation_rate_limits_owner on public.image_generation_rate_limits
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create or replace function public.consume_image_quota()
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

  insert into public.image_generation_rate_limits (user_id, window_started_at, request_count)
  values (v_user_id, now(), 1)
  on conflict (user_id) do update
  set
    window_started_at = case
      when public.image_generation_rate_limits.window_started_at <= now() - interval '24 hours' then now()
      else public.image_generation_rate_limits.window_started_at
    end,
    request_count = case
      when public.image_generation_rate_limits.window_started_at <= now() - interval '24 hours' then 1
      else public.image_generation_rate_limits.request_count + 1
    end
  returning request_count into v_count;

  return v_count <= 5;
end;
$function$;

revoke all on function public.consume_image_quota() from public, anon;
grant execute on function public.consume_image_quota() to authenticated;
grant select, insert, update on table public.image_generation_rate_limits to authenticated;

commit;
