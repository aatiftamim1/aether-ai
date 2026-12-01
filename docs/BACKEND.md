# AETHER AI — Backend (Project 3)

## Current implementation

- Supabase Auth email/password sign-up, sign-in and password reset.
- Browser uses only the Supabase publishable key.
- Chat history is stored in `conversations` and `messages` under the signed-in user's RLS context.
- AI agents, projects, project-file metadata, saved messages and user preferences are persisted in their own user-scoped tables with RLS.
- AI requests go through `supabase/functions/chat`; provider credentials stay server-side.
- Chat function validates the user JWT, validates request size/roles and inline image payloads, validates the model tier **before** consuming quota, enforces a database-backed quota of 12 requests per minute per user, then proxies an OpenAI-compatible streaming response. The server-side Supabase client uses the function's own `SUPABASE_ANON_KEY`/publishable key, **not** a caller-supplied `apikey` header, and never a service-role key; identity comes from the verified JWT and RLS. Provider response bodies are not forwarded; `LLM_API_URL` must be HTTPS (or http localhost in local dev).
- Web Search is explicitly opt-in in the composer and adds OpenRouter's `openrouter:web_search` server tool to that request; provider search usage may incur extra charges.
- Image Studio now calls a separate authenticated `image` Edge Function using OpenRouter's dedicated `POST /api/v1/images` endpoint. It validates prompt/aspect ratio, keeps the provider key server-side, and uses a 5-per-24-hour user quota. The UI can generate, download, and save to Library. Migration `0008_image_generation_quota.sql` and the Edge Function are prepared but **not applied/deployed**, so live generation still requires review, deployment, the server secret, and authenticated provider testing.
- Image attachment previews are compressed and bounded before sending. Only the newest three attachment contents are sent per request; PDF/Word files can be uploaded but are not text-extracted by the current client.
- Provider URL and model are selected on the server with `LLM_API_URL`, `LLM_MODEL`, and optional per-tier model settings. The browser sends only one of the fixed Aether tier labels; it cannot select arbitrary provider model IDs.
- The clearly labeled local demo provider is available only when explicitly selected; it is not a real AI fallback.
- Library now has a cloud adapter for authenticated private uploads, owner-scoped metadata listing, short-lived signed download/preview URLs, and deletion. Local-only mode remains available when Supabase is not configured. Cloud Library requires migration `0005_library_storage.sql`, which is prepared but **not applied**.
- Project files now support authenticated private uploads to `project-files`, owner-scoped metadata, short-lived signed download URLs, and storage cleanup before file/project deletion. Migration `0007_project_file_storage.sql` is prepared but **not applied**; existing project-file rows remain valid with a NULL storage path.
- Memory now supports user-managed create/list/update/delete, account RLS, `memory_enabled` gating, and bounded context injection into the first user message. Temporary chats skip saved Memory. It is not automatically extracted from conversations. Migration `0006_user_memory.sql` is prepared but **not applied**, so cloud Memory CRUD/retrieval is not live until approval and application.

## Required browser environment

Copy `.env.example` to `.env.local` and provide only:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

The publishable key is intended for browser use. Never put `sb_secret_*`, `service_role`, provider keys, or GitHub tokens in a `VITE_*` variable.

## Required Edge Function secrets

In Supabase Dashboard → Edge Functions → Secrets, set:
- `LLM_API_KEY` — provider API key (server-side only)
- `LLM_API_URL` — optional; defaults to `https://openrouter.ai/api/v1/chat/completions`
- `LLM_MODEL` — optional default model; defaults to `gpt-4o-mini`
- `LLM_MODEL_PRO`, `LLM_MODEL_CORE`, `LLM_MODEL_LIGHT`, `LLM_MODEL_VISION` — optional per-tier provider model IDs; each falls back to `LLM_MODEL`
- `LLM_IMAGE_MODEL` — optional OpenRouter image model; defaults to `google/gemini-3.1-flash-image`
- `LLM_IMAGE_API_URL` — optional; defaults to `https://openrouter.ai/api/v1/images` and is restricted to OpenRouter HTTPS

Do not put `LLM_API_KEY` in GitHub source files, `.env.example` with a real value, or the frontend.

## Database setup

The core schema is defined by `supabase/migrations/0001_aether_supabase.sql` and `0002_backend_hardening.sql`. Together they create the profiles, settings, projects, project-file metadata, agents, conversations, messages, saved and chat rate-limit tables; enable RLS; add ownership checks; harden function search paths; optimize RLS expressions; and grant authenticated Data API privileges.

**Live migration history read-only verified on 2026-11-30:** `0001_aether_supabase`, `0002_backend_hardening`, `0003_owner_roles`, `0004_attachments`, `0005_library_storage`, `0006_user_memory`, `0007_project_file_storage`, `0008_image_generation_quota`, `0009_owner_roles_policy_performance`, `0010_attachment_message_index`, `0011_owner_stats`, `0012_custom_skills`, `0013_owner_stats_anon_revoke`, `0014_custom_skills_anon_revoke` are applied; all application tables have RLS enabled. `0011`+ were applied by the reviewed workflow below. (Some historical docs and entries still say a given migration "was not applied"; that was true at the time. The current state is the list above.)

New public tables are not automatically exposed to the Data API on new Supabase projects. Each new migration must explicitly grant the required privileges to authenticated users; RLS remains mandatory and enabled on every application table.

## Reviewed migration workflow (apply reviewed migrations on push)

`.github/workflows/apply-migrations.yml` (`Apply reviewed Supabase migrations`) applies **only** explicitly allowlisted migration files to Supabase, **only** on pushes to `backend-deploy`. It never runs on `master`, pull requests, or arbitrary migration edits.

**How to use it:**
1. Review a migration file under `supabase/migrations/`.
2. Add exactly its filename (e.g. `0015_example.sql`) to `supabase/migrations/APPLY`, one per line (`#` comments allowed).
3. Push `backend-deploy`. The workflow applies each new file, records it in `supabase_migrations.schema_migrations`, verifies the effect, and empties nothing itself — clear the queue by removing applied entries in a follow-up commit (optional; already-recorded names are skipped).

**Requirements:** repository secrets `SUPABASE_ACCESS_TOKEN` and `SUPABASE_PROJECT_ID`. The token is only read from GitHub secrets, is never printed, and is never written to the repo. `contents: read` permission only. Concurrency `aether-apply-migrations`, `cancel-in-progress: false`, 10-minute timeout. Manual `workflow_dispatch` is provided (from the repository default branch) with optional comma-separated `files`; it falls back to `APPLY`.

**Safety** (`scripts/apply-migrations.mjs`):
- filename must match `^\d{4}_[a-z0-9_]+\.sql$`; file must exist inside `supabase/migrations`; file must be non-empty;
- allowlist from `APPLY`, or `MIGRATION_FILES`; nothing else is ever applied;
- refuses executable SQL containing `drop table`, `truncate`, `delete from`, `drop schema/database`, `drop column/constraint`, or `grant ... to anon|public`; SQL comments (`--`, `/* */`) are stripped before scanning so a comment can say *why* something is safe;
- skips anything already recorded in `schema_migrations` by name; safe to re-run;
- applies each file in a single Management API call (atomic per file), records history with `on conflict (version) do nothing`, then verifies: `public.owner_stats()` exists for `0011`, `public.custom_skills` exists with `relrowsecurity = true` for `0012`/`0014`;
- any API, history, or verification error fails the job (`::error::`), nothing silently green.

**CI:** the normal CI workflow validates the allowlist without touching the database (`DRY_RUN=1 node scripts/apply-migrations.mjs`). Applying migrations remains an explicit, reviewed act of editing `APPLY`. The `deploy-chat.yml` / `deploy-image.yml` workflows remain manual-only and still do **not** apply database migrations. A `revoke` migration (e.g. `0013`, `0014`) needs no extra approval beyond the `APPLY` edit; it only reduces privilege.

## Chat function deployment status

The previously deployed `chat` Edge Function was verified ACTIVE with JWT verification enabled. The latest source changes on `backend-deploy` (including web search and image payload validation) have **not** been deployed by this work. The GitHub Actions workflow `.github/workflows/deploy-chat.yml` remains manual-only and deploys only the `chat` Edge Function. It expects GitHub Actions secrets `SUPABASE_ACCESS_TOKEN` and `SUPABASE_PROJECT_ID`.

Before the latest source can provide real AI chat:
1. Review and explicitly deploy the current `chat` Edge Function source.
2. Set `LLM_API_KEY` in Supabase Dashboard → Edge Functions → Secrets.
3. Optionally set `LLM_API_URL` and model-tier variables.
4. Confirm the provider account has access to the configured models.
5. Sign in to AETHER and test an authenticated chat request.

The chat and image deployment workflows are manual-only; `deploy-image.yml` deploys only the `image` function. The workflows do not apply database migrations. No production deployment or migration was performed during this work.

## Verification

- Frontend checks: run `pnpm install --frozen-lockfile`, `pnpm test`, and `pnpm build`.
- Edge Function: type-check with Deno and exercise authenticated, unauthenticated, invalid-payload, quota-limit and provider-error paths in a non-production environment.
- Database: after applying each migration in an approved environment, verify RLS isolation using two separate test users and run Supabase security/performance advisors.
- Database safety (read-only): `node scripts/verify-db-safety.mjs` re-checks, on every `backend-deploy` push in CI (`db-safety` job, needs `SUPABASE_ACCESS_TOKEN` + `SUPABASE_PROJECT_ID` secrets): RLS on every public table; `custom_skills_owner` policy shape; `anon` has no `SELECT/INSERT/UPDATE/DELETE` on `custom_skills`; every `SECURITY DEFINER` public function pins `search_path` and has no `PUBLIC` execute; `owner_stats()` anon/authenticated execute split. Read-only queries only; nothing is written; token never printed; any failure fails the job. This is **not** a two-user RLS isolation test (that still needs two real authenticated accounts); it verifies structure, not row-level outcomes.
- Library: CI unit tests cover the client adapter's ownership-scoped paths; a live upload/download/delete flow still requires migration 0005, authenticated account testing, and explicit migration approval.
- Memory: CI unit tests cover user-scoped persistence and retrieval gating; live two-user RLS and chat-context behavior require migration 0006 and authenticated testing.
- Project files: CI unit tests cover authenticated upload/download paths; live storage/RLS tests require migration 0007 and an authenticated project.
- Image Studio: CI type-checks the Edge Function and tests the authenticated client transport; real generation requires migration 0008, manual function deployment, `LLM_API_KEY`, and provider billing/access.

## Known scope

Memory schema, user-curated controls, persistence adapter, retrieval gating, and chat-context integration are implemented in source; migration 0006 is **not applied**, so the cloud feature is prepared, not live. Automatic memory extraction is not implemented. Agent, project and saved-message adapters are implemented but still require live two-user RLS tests after the migration is applied. Project file content storage is prepared in source; migration 0007 is not applied.

## Live database advisor snapshot (2026-11-30)

- Project status: `ACTIVE_HEALTHY`.
- `chat`: `ACTIVE`, version 8, `verify_jwt=true`. A read-only diff of deployed source against `supabase/functions/chat/index.ts` confirmed it is stale: deployed code defaults to OpenAI's chat endpoint, accepts text-only messages, and does not include the current repository's OpenRouter default, inline-image payload support, or opt-in web search. Current repository features are not live until the function is reviewed and deployed.
- Security Advisor reports `is_owner()` and `has_owner()` as authenticated-callable `SECURITY DEFINER` functions. Catalog inspection confirmed both are boolean-only, use `SET search_path = ''`, schema-qualify references, and have no `anon`/`PUBLIC` execute grant. They are intentionally used by owner-role RLS; review the warning as an intentional exception, not as proof that the function should be made `SECURITY INVOKER`.
- Auth leaked-password protection is disabled; enable it in Supabase Auth settings when ready.
- Performance Advisor reports two permissive `owner_roles` SELECT policies and an unindexed `granted_by` foreign key. Migration 0009 addresses these; it remains unapplied pending explicit approval. Eight unused-index notices were observed; do not remove indexes based only on low traffic.
