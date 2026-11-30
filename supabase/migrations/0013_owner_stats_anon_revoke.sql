-- Supabase default privileges grant EXECUTE on new public functions to anon.
-- owner_stats() already returns NULL when auth.uid() is null or the caller is
-- not an owner, so this is not a data leak; it only aligns the grant surface
-- with the documented "authenticated only" contract.
revoke all on function public.owner_stats() from anon;
