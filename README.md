# AETHER AI — Luxury Fantasy UI/UX (Project 1)

**PROJECT 1 of 3** in the AETHER AI platform. This repository is a Vite + React frontend. It contains the UI and client-side service layer; real AI streaming and the secure server backend are separate integrations.

## Run

```sh
pnpm install
cp .env.example .env.local
pnpm dev        # http://localhost:5173
pnpm build      # production build -> dist/
pnpm preview    # preview the build
pnpm test       # Vitest unit tests (64 tests currently pass)
```

## Supabase connection

The repo is configured for the **AETHER AI** Supabase project. The public project URL and publishable key are in `.env.example`; copy it to `.env.local` before running locally. The publishable key is browser-safe, but database tables still require Supabase Auth and correct Row Level Security (RLS) policies.

**Never add a Supabase service-role/secret key to Vite variables, frontend files, or GitHub.** Put server-only secrets in Supabase Edge Function secrets or a trusted backend environment.

The Supabase client is in `src/services/supabase.js`. `supabaseConfigured()` checks whether the environment is set, and `supabasePing()` performs a lightweight Auth client check. Read-only live verification on 2026-11-30: project `fjzdiezqninvwvbeulnf` is `ACTIVE_HEALTHY`; migrations `0001_aether_supabase`, `0002_backend_hardening`, and `0003_owner_roles` are applied; `chat` is `ACTIVE` (version 8) with `verify_jwt=true`. Migrations `0004`–`0008` and migration `0009` are not applied. Server-only `LLM_API_KEY` and provider/model secrets are still required for real AI.

## Design

Minimal · Clean · Elegant · Premium · Magical · Futuristic · Responsive. Honors `prefers-reduced-motion`.

## Modules

Home · Explore · AI Agents · Projects · Software Studio · Image Studio · Cyber Lab · Business · Library · History · Saved · Themes · Settings.

## PWA

The app includes a web app manifest, install prompt, service worker, safe static caching, and an offline fallback. Installability and offline behavior require browser verification; they are validated here through manifest/build checks, not a real browser.

## AI request behavior

- **Web Search** is opt-in from the composer and is forwarded to the authenticated Edge Function as `webSearch`; the OpenRouter server-side web search tool is enabled only for that request. Search may add provider usage charges.
- **Image generation** now has a separate authenticated Edge Function proxy to OpenRouter's dedicated Image API, a 5-per-24-hour user quota, and a functional Image Studio generate/download/save-to-Library UI. **Migration 0008 and the image function are not applied/deployed**, so generation is prepared but not live until reviewed, deployed, and configured.
- **Attachment context** sends bounded image previews and extracted text; the original upload remains in private Storage. Only the newest three attachment contents are included per AI request. PDF text extraction and DOCX text extraction are implemented in the browser; neither has been browser-verified yet.
- Live OpenRouter search/image generation and real user upload flows still require the server secret and reviewed Supabase migration/storage setup; CI does not claim those live integrations were tested.

## Backend status

The `backend-deploy` branch contains the authenticated Supabase chat proxy (`supabase/functions/chat/index.ts`), email authentication UI (`AuthGate`/`AuthPanel`), RLS-scoped persistence, and migrations. See [`docs/BACKEND.md`](docs/BACKEND.md).

Verified for project `fjzdiezqninvwvbeulnf`: migrations `0001_aether_supabase`, `0002_backend_hardening`, and `0003_owner_roles` are applied. The nine core tables from 0001/0002 plus `owner_roles` have RLS enabled. The `chat` Edge Function is `ACTIVE` (version 8), `verify_jwt=true`, but a read-only source comparison confirmed that the deployed version is stale: it defaults to `https://api.openai.com/v1/chat/completions`, accepts only text messages, and lacks the current repository's OpenRouter default, bounded inline image support, and opt-in web search. Do not treat the latest repository features as live until the function is reviewed and deployed. `is_owner()` and `has_owner()` are intentional boolean-only `SECURITY DEFINER` helpers: both use an empty `search_path`, schema-qualified references, and are executable by `authenticated`/`service_role` but not `anon`/`PUBLIC`. Supabase Advisor still reports authenticated-callable definer warnings for these RLS helpers. A server-only `LLM_API_KEY` (+ `LLM_API_URL`, `LLM_MODEL_CORE`, OpenRouter `https://openrouter.ai/api/v1/chat/completions`) must still be set in Supabase Edge secrets for **real AI**; the secret's presence/value was not inspected and no secrets are committed.

Migration `0004_attachments.sql`, `0005_library_storage.sql`, `0006_user_memory.sql`, `0007_project_file_storage.sql`, and `0008_image_generation_quota.sql` are prepared in GitHub but **not applied**. Their private tables/buckets and cloud features are not live. The image Edge Function is not deployed. Migration `0009_owner_roles_policy_performance.sql` is also prepared but **not applied**; it combines the two permissive `owner_roles` SELECT policies and adds the missing `granted_by` FK index. Do not apply these migrations until reviewed and explicitly approved. Supabase Performance Advisor currently flags the duplicate owner-role policies and missing FK index; eight other indexes are reported unused, but they are retained because lack of observed traffic is not enough evidence to remove them. Auth leaked-password protection is currently disabled and requires a dashboard setting change.
