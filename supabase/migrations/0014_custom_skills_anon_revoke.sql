-- Supabase default privileges give new public tables to anon as well. The
-- custom_skills RLS policy already blocks anon rows (auth.uid() is null), but
-- the client only ever talks to this table as an authenticated user, so drop
-- the unnecessary anon grant to keep the privilege surface minimal.
revoke all on table public.custom_skills from anon;
