-- PROPOSAL ONLY — NOT APPLIED, NOT in supabase/migrations/APPLY.
--
-- `public.owner_stats()` is SECURITY DEFINER and returns NULL for non-owners,
-- uses schema-qualified `auth.*` / `public.*`, and currently pins
-- `search_path = public`. Supabase recommends `search_path = ''`. All references
-- in the body are already schema-qualified, so this `alter` is safe and keeps
-- behavior identical. Review + apply separately if desired.
alter function public.owner_stats() set search_path = '';
