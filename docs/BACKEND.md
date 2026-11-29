# AETHER AI — Backend (Project 3)

## Current implementation

- Supabase Auth email/password sign-up, sign-in and password reset.
- Browser uses only the Supabase publishable key.
- Chat history is stored in `conversations` and `messages` under the signed-in user's RLS context.
- AI agents, projects, project-file metadata, saved messages and user preferences are persisted in their own user-scoped tables with RLS.
- AI requests go through `supabase/functions/chat`; provider credentials stay server-side.
- Chat function validates the user JWT, validates request size/roles, enforces a database-backed quota of 12 requests per minute per user, then proxies an OpenAI-compatible streaming response.
- Provider URL and model are selected on the server with `LLM_API_URL`, `LLM_MODEL`, and optional per-tier model settings. The browser sends only one of the fixed Aether tier labels; it cannot select arbitrary provider model IDs.
- The local demo provider remains available when Supabase is not configured.

## Required browser environment

Copy `.env.example` to `.env.local` and provide only:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

The publishable key is intended for browser use. Never put `sb_secret_*`, `service_role`, provider keys, or GitHub tokens in a `VITE_*` variable.

## Required Edge Function secrets

In Supabase Dashboard → Edge Functions → Secrets, set:
- `LLM_API_KEY` — provider API key (server-side only)
- `LLM_API_URL` — optional; defaults to the OpenAI-compatible Chat Completions URL
- `LLM_MODEL` — optional default model; defaults to `gpt-4o-mini`
- `LLM_MODEL_PRO`, `LLM_MODEL_CORE`, `LLM_MODEL_LIGHT`, `LLM_MODEL_VISION` — optional per-tier provider model IDs; each falls back to `LLM_MODEL`

Do not put `LLM_API_KEY` in GitHub source files, `.env.example` with a real value, or the frontend.

## Database setup — NOT APPLIED

The reviewed initial schema is `supabase/migrations/0001_aether_supabase.sql`. It creates the profiles, settings, projects, project-file metadata, agents, conversations, messages, saved and chat rate-limit tables; enables RLS; adds ownership checks; and grants authenticated Data API privileges.

**This migration has not been applied to the live Supabase project.** The chat function's quota RPC will return a configuration error until the migration is applied. Review the SQL and take a database backup before applying it in the Supabase SQL Editor or via an approved migration workflow.

New public tables are not automatically exposed to the Data API on new Supabase projects. This migration explicitly grants the required privileges to the authenticated role; RLS remains mandatory and is enabled on every application table.

## Deploying the chat function — NOT DEPLOYED

The GitHub Actions workflow `.github/workflows/deploy-chat.yml` is manual-only and deploys only the `chat` Edge Function. It expects GitHub Actions secrets `SUPABASE_ACCESS_TOKEN` and `SUPABASE_PROJECT_ID`.

Before deployment:
1. Review and apply the database migration separately.
2. Set the Edge Function secrets listed above in Supabase.
3. Confirm the GitHub Actions secrets are present.
4. Run the manual workflow from the `backend-deploy` branch and inspect its logs.

The workflow does not apply database migrations. No production deployment is performed automatically.

## Verification

- Frontend build: run `pnpm install --frozen-lockfile` and `pnpm build`.
- Edge Function: type-check with Deno and exercise authenticated, unauthenticated, invalid-payload, quota-limit and provider-error paths in a non-production environment.
- Database: after applying the migration in an approved environment, verify RLS isolation using two separate test users and run Supabase security/performance advisors.

## Known scope

Library file-content storage and long-term memory still need dedicated storage/schema adapters. Agent, project, project-file metadata and saved-message adapters are implemented but still require live two-user RLS tests after the migration is applied.
