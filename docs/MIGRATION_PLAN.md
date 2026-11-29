# AETHER AI — Supabase Migration Plan (PREPARED, NOT APPLIED)

> **No migration has been applied by this agent.** Live database currently has
> migrations `0001_aether_supabase`, `0002_backend_hardening`, `0003_owner_roles`
> applied. Migrations `0004`–`0008` exist in the repository but are **not applied**.
> Apply only after explicit owner approval.

## Live vs repo migration status

| Migration | Live | Repo | Notes |
|---|---|---|---|
| 0001_aether_supabase | ✅ | ✅ | base schema + RLS |
| 0002_backend_hardening | ✅ | ✅ | policy hardening + indexes |
| 0003_owner_roles | ✅ | ✅ | owner_roles + SECURITY DEFINER helpers |
| 0004_attachments | ❌ | ✅ | `attachments` table + private `attachments` bucket + storage RLS |
| 0005_library_storage | ❌ | ✅ | `library_items` + private `library-files` bucket |
| 0006_user_memory | ❌ | ✅ | `memories` table |
| 0007_project_file_storage | ❌ | ✅ | `storage_path` column on `project_files` + `project-files` bucket |
| 0008_image_generation_quota | ❌ | ✅ | `image_generation_rate_limits` + `consume_image_quota()` |

## Impact summary

- **0004 attachments**: enables attachment metadata + private storage. Required for attachment upload flows. Adds storage bucket + RLS. No data loss.
- **0005 library**: enables cloud Library storage. Required for `libraryService` cloud mode and Image Studio save-to-Library.
- **0006 memory**: enables user-managed Memory persistence. Required for `memoryService`.
- **0007 project files**: enables project file content storage. Required for project file cloud content.
- **0008 image quota**: required for `image` Edge Function (consume_image_quota RPC). Without it, image generation returns 503.

## Prerequisites before applying

1. Owner approval for each migration (or batch).
2. Backup/snapshot of live DB (Supabase dashboard → Database → Backups).
3. Verify no NULL `user_id` rows in existing tables (migration 0001 note).
4. Apply in order 0004 → 0008.
5. After apply, grant table privileges are included in migrations; verify via advisors.
6. Deploy `image` Edge Function (manual workflow) — requires migration 0008 first.

## Security advisor items to address (non-blocking)

- `has_owner` / `is_owner` are `SECURITY DEFINER` and executable by `authenticated`. Review intent; revoke EXECUTE if not needed.
- Leaked password protection disabled — enable in Supabase Auth settings (dashboard).
- Unindexed FK `owner_roles.granted_by` — add index (could bundle into a future migration).

## Not applied by this agent

All of the above remain prepared-only. No `execute_sql` DDL was run.
