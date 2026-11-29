# AETHER AI — Luxury Fantasy UI/UX (Project 1)

**PROJECT 1 of 3** in the AETHER AI platform. This repository is a Vite + React frontend. It contains the UI and client-side service layer; real AI streaming and the secure server backend are separate integrations.

## Run

```sh
pnpm install
cp .env.example .env.local
pnpm dev        # http://localhost:5173
pnpm build      # production build -> dist/
pnpm preview    # preview the build
pnpm test       # Vitest unit tests
```

## Supabase connection

The repo is configured for the **AETHER AI** Supabase project. The public project URL and publishable key are in `.env.example`; copy it to `.env.local` before running locally. The publishable key is browser-safe, but database tables still require Supabase Auth and correct Row Level Security (RLS) policies.

**Never add a Supabase service-role/secret key to Vite variables, frontend files, or GitHub.** Put server-only secrets in Supabase Edge Function secrets or a trusted backend environment.

The Supabase client is in `src/services/supabase.js`. `supabaseConfigured()` checks whether the environment is set, and `supabasePing()` performs a lightweight Auth client check. The selected Supabase project is active; migrations `0001_aether_supabase` + `0002_backend_hardening` + `0003_owner_roles` are applied (10 RLS tables incl. `owner_roles`); `chat` Edge Function is `ACTIVE`, `verify_jwt=true` (live version is older than repo source — redeploy required via manual workflow). Server-only `LLM_*` Edge secrets still required for real AI. The active publishable key is `sb_publishable_Fx7q0bWKof7Rafoiw-SF0w_2l-YbE76` (see `.env.example`); Cloudflare Pages must use this same value for `VITE_SUPABASE_PUBLISHABLE_KEY`.

## Design

Minimal · Clean · Elegant · Premium · Magical · Futuristic · Responsive. Honors `prefers-reduced-motion`.

## Modules

Home · Explore · AI Agents · Projects · Software Studio · Image Studio · Cyber Lab · Business · Library · History · Saved · Themes · Settings.

## PWA

The app includes a web app manifest, install prompt, service worker, safe static caching, and an offline fallback. Installability and offline behavior require browser verification; they are validated here through manifest/build checks, not a real browser.

## AI request behavior

- **Web Search** is opt-in from the composer and is forwarded to the authenticated Edge Function as `webSearch`; the OpenRouter server-side web search tool is enabled only for that request. Search may add provider usage charges.
- **Image generation** now has a separate authenticated Edge Function proxy to OpenRouter's dedicated Image API, a 5-per-24-hour user quota, and a functional Image Studio generate/download/save-to-Library UI. **Migration 0008 and the image function are not applied/deployed**, so generation is prepared but not live until reviewed, deployed, and configured.
- **Attachment context** sends bounded image previews and extracted text; the original upload remains in private Storage. Only the newest three attachment contents are included per AI request. PDF/Word uploads are stored, but content extraction for those formats is not implemented.
- Live OpenRouter search/image generation and real user upload flows still require the server secret and reviewed Supabase migration/storage setup; CI does not claim those live integrations were tested.

## Backend status

The `backend-deploy` branch contains the authenticated Supabase chat proxy (`supabase/functions/chat/index.ts`), email authentication UI (`AuthGate`/`AuthPanel`), RLS-scoped persistence, and migrations. See [`docs/BACKEND.md`](docs/BACKEND.md).

Verified for project `fjzdiezqninvwvbeulnf`: migrations `0001_aether_supabase` + `0002_backend_hardening` + `0003_owner_roles` applied; tables `profiles`, `user_settings`, `projects`, `project_files`, `agents`, `conversations`, `messages`, `saved`, `chat_rate_limits`, `owner_roles` with **RLS enabled**; `chat` Edge Function `ACTIVE`, `verify_jwt=true` (live source older than repo — redeploy required). A server-only `LLM_API_KEY` (+ `LLM_API_URL`, `LLM_MODEL_CORE`, OpenRouter `https://openrouter.ai/api/v1/chat/completions`) must still be set in Supabase Edge secrets for **real AI**; not verified here and no secrets committed. Security advisor: `has_owner`/`is_owner` are `SECURITY DEFINER` executable by authenticated (review whether intended); leaked password protection disabled (enable in Auth settings). Performance advisor: one unindexed FK (`owner_roles.granted_by`) and 8 unused indexes (informational).

The Library service now supports authenticated private Supabase storage through migration `0005_library_storage.sql` (private `library-files` bucket + owner RLS) and signed downloads. **Migration 0005 is prepared in GitHub but not applied**, so cloud Library storage is not live yet. Local-only Library mode remains available when Supabase is not configured. User-managed Memory now has a private RLS schema, CRUD service/UI, bounded retrieval in chat context, and skips retrieval in temporary chats. **Migration 0006 is prepared but not applied**; Memory is user-curated only, not automatically extracted. Project file uploads now use a private `project-files` bucket, owner-scoped metadata, signed downloads, and storage cleanup on project/file deletion. **Migration 0007 is prepared but not applied**; cloud project file contents are not live yet.
