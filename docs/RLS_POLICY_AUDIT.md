# AETHER AI — RLS / Storage Policy Audit

**Snapshot:** 2026-11-30  
**Branch:** `backend-deploy`  
**Method:** Read-only Supabase catalog inspection plus the existing `scripts/verify-db-safety.mjs` CI checker.  
**Scope:** Public table RLS/policies, sensitive owner predicates, Storage buckets/policies, SECURITY DEFINER functions, and privilege surface.

## Severity summary

- **Critical: none found**
- **High: none found**
- **Medium: runtime two-user isolation test still required**
- **Low: defense-in-depth hardening proposals below; not applied**

No catalog check found a public/anon policy, `USING (true)`, `WITH CHECK (true)`, a sensitive table lacking an `auth.uid()` owner predicate, a public Storage bucket, or an unpinned SECURITY DEFINER function.

## Public tables and exact policies

RLS is enabled on **15/15** public base tables. Every listed policy targets `authenticated` only.

| Table | Policy | Command | Owner scope |
| --- | --- | --- | --- |
| `agents` | `agents_owner` | ALL | `user_id = auth.uid()` |
| `attachments` | `attachments_owner` | ALL | `user_id = auth.uid()` |
| `chat_rate_limits` | `chat_rate_limits_owner` | ALL | `user_id = auth.uid()` |
| `conversations` | `conversations_owner` | ALL | `user_id = auth.uid()` plus owned project/agent |
| `custom_skills` | `custom_skills_owner` | ALL | `user_id = auth.uid()` |
| `image_generation_rate_limits` | `image_generation_rate_limits_owner` | ALL | `user_id = auth.uid()` |
| `library_items` | `library_items_owner` | ALL | `user_id = auth.uid()` |
| `memories` | `memories_owner` | ALL | `user_id = auth.uid()` |
| `messages` | `messages_owner` | ALL | `user_id = auth.uid()` plus owned conversation |
| `owner_roles` | `owner_roles_select` | SELECT | `auth.uid() = user_id OR has_owner()`; no user write policy |
| `profiles` | `profiles_owner` | ALL | `id = auth.uid()` |
| `project_files` | `project_files_owner` | ALL | `user_id = auth.uid()` plus owned project |
| `projects` | `projects_owner` | ALL | `user_id = auth.uid()` |
| `saved` | `saved_owner` | ALL | `user_id = auth.uid()` plus owned conversation/message |
| `user_settings` | `user_settings_owner` | ALL | `user_id = auth.uid()` |

All owner policies use the corresponding predicate in `USING` and `WITH CHECK` where applicable. No public policy targets `anon` or `PUBLIC`; no public policy has a literal-true predicate.

## Storage

- Buckets: `attachments`, `library-files`, `project-files`; all `public=false`.
- `storage.objects`: RLS enabled.
- 12 policies, all `authenticated`:
  - `attachments_obj_read`, `attachments_obj_insert`, `attachments_obj_update`, `attachments_obj_delete`
  - `library_files_obj_read`, `library_files_obj_insert`, `library_files_obj_update`, `library_files_obj_delete`
  - `project_files_obj_read`, `project_files_obj_insert`, `project_files_obj_update`, `project_files_obj_delete`
- Each policy scopes the bucket and the first folder segment to `auth.uid()` using `storage.foldername(name)[1]`. INSERT policies use `WITH CHECK`; read/delete use `USING`.

No Storage policy grants anon/PUBLIC or uses `true`.

## SECURITY DEFINER functions

- `public.has_owner()` — pinned `search_path=""`; no PUBLIC execute.
- `public.is_owner()` — pinned `search_path=""`; no PUBLIC execute.
- `public.owner_stats()` — pinned `search_path=public`; schema-qualified references; owner-gated; anon cannot execute; authenticated can; no PUBLIC execute.

## Findings and review proposals

### Medium — runtime isolation remains unverified

Catalog structure cannot prove runtime user A cannot access user B's rows/objects. A two-user test is still needed for the 12 sensitive tables listed in the checker and for each Storage bucket. This test requires two real authenticated accounts; previous account creation was blocked by Supabase email rate limiting. Do not mark runtime isolation as tested until this is completed.

### Low — anon table grants remain on 14/15 public tables

`anon` retains table-level SELECT/INSERT/UPDATE/DELETE grants on 14 public tables; `custom_skills` is revoked. RLS is enabled on all tables and no anon policy exists, so the catalog audit indicates no anon row access. This is defense-in-depth, not a current exposure finding.

Proposal for review only: `docs/proposals/0015_revoke_anon_table_grants.sql`.

### Low — FORCE ROW LEVEL SECURITY is off on 15/15 public tables

The table owner (postgres) can bypass RLS. The app uses Supabase Data API roles rather than the table owner, so this is not currently an app-user bypass. No change made.

### Low — owner_stats search_path consistency

`owner_stats()` currently pins `search_path=public`; it is owner-gated and its references are schema-qualified. A stricter empty search path is proposed for consistency with the owner helpers.

Proposal for review only: `docs/proposals/0016_owner_stats_search_path.sql`.

### Low — owner_roles is SELECT-only for authenticated users

The `owner_roles_select` policy is read-only. Owner-role writes remain on the privileged administrative path; no user-facing write policy was added.

## Actions taken

- Extended the existing `db-safety` CI checker; no duplicate checker.
- Added regression tests for public and Storage catalog audits and severity/limitations.
- Added this report and kept both SQL proposals outside `supabase/migrations/` and outside `supabase/migrations/APPLY`.
- **No data writes, no migration application, no policy removal/alteration, no secrets accessed, and no `master` changes.**


## Safe code-level hardening added (2026-11-30)

No SQL policy changed; no DB object altered; nothing applied. On `backend-deploy`:

- `scripts/verify-db-safety.mjs` `isTrueLiteral` hardened to catch `true`, `(true)`, `((true))`, `'t'`, `t`, `true::boolean`, `(true)::boolean`, `'t'::boolean`, while not flagging `(SELECT true)` or `true AND x`. RLS/policy logic unchanged; all current checks still pass.
- New `src/services/supabaseSecurity.test.js` regression tests: browser client uses only `VITE_SUPABASE_PUBLISHABLE_KEY`/publishable (or legacy `VITE_SUPABASE_ANON_KEY`), never `SUPABASE_SERVICE_ROLE_KEY` / `service_role` / `sb_secret_*`; shipped source has no service-role/secret-key assignment; no `verify_jwt:false`, no RLS disable, no `DROP POLICY`.
- Reviewed low findings once more:
  - **anon table grants (Low):** not currently exploitable; proposal `docs/proposals/0015_revoke_anon_table_grants.sql` stays review-only.
  - **FORCE ROW LEVEL SECURITY off (Low):** not a current bypass for app roles; **not** proposing `FORCE` because `owner_stats()` is `SECURITY DEFINER` owned by `postgres`, and forcing RLS on the owner could break it until owner policies are added. No change.
  - **`owner_stats()` `search_path=public` (Low):** proposal `docs/proposals/0016_owner_stats_search_path.sql` stays review-only.
  - **`owner_roles` SELECT-only (Low):** intentional; no change.
- **Medium two-user isolation still needs two real authenticated accounts; not claimed.**
