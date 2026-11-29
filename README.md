# AETHER AI — Luxury Fantasy UI/UX (Project 1)

**PROJECT 1 of 3** in the AETHER AI platform. This repository is a Vite + React frontend. It contains the UI and client-side service layer; real AI streaming and the secure server backend are separate integrations.

## Run

```sh
pnpm install
cp .env.example .env.local
pnpm dev        # http://localhost:5173
pnpm build      # production build -> dist/
pnpm preview    # preview the build
```

## Supabase connection

The repo is configured for the **AETHER AI** Supabase project. The public project URL and publishable key are in `.env.example`; copy it to `.env.local` before running locally. The publishable key is browser-safe, but database tables still require Supabase Auth and correct Row Level Security (RLS) policies.

**Never add a Supabase service-role/secret key to Vite variables, frontend files, or GitHub.** Put server-only secrets in Supabase Edge Function secrets or a trusted backend environment.

The Supabase client is in `src/services/supabase.js`. `supabaseConfigured()` checks whether the environment is set, and `supabasePing()` performs a lightweight Auth client check. The selected Supabase project is active; its public schema currently has no application tables, so chat/data persistence is not yet migrated to Supabase.

## Design

Minimal · Clean · Elegant · Premium · Magical · Futuristic · Responsive. Honors `prefers-reduced-motion`.

## Modules

Home · Explore · AI Agents · Projects · Software Studio · Image Studio · Cyber Lab · Business · Library · History · Saved · Themes · Settings.

## Backend status\n\nThe `backend-deploy` branch contains the authenticated Supabase chat proxy, email authentication UI, RLS-scoped conversation/message, agent, project, saved-item and preference persistence, and the initial database migration. See [`docs/BACKEND.md`](docs/BACKEND.md) for setup. Both database migrations are applied and the `chat` Edge Function is deployed with JWT verification enabled. A server-side `LLM_API_KEY` still needs to be configured in Supabase before real AI responses work. Library file-content storage and long-term memory persistence are still pending.\n\n## Scope and honesty

UI/demo features remain illustrative until connected to real backend APIs. Business numbers, AI responses, and security findings are not real unless returned by their actual integrations.
