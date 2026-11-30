# PROJECT 2 — AETHER AI Functions & Modules (started)

Continues **Project 1** (`../README.md`). **No redesign.** Same `AETHER AI`
platform. Frontend-only now; **Project 3** (backend + DB) connects when configured.
Nothing fake; no real backend calls; no real revenue/security/image output.

## Service layer (`src/services/`)
- `storage.js` — local-first persistence (localStorage). Swapped for Project 3 DB.
- `llm.js` — provider abstraction. `localDemoProvider` (honest, NOT real AI),
  `streamChat`, `backendConfigured` (`VITE_API_BASE`). **API keys server-side in
  Project 3, NEVER client.**
- `chatService.js` — conversations + messages: create/list/search/rename/pin/
  archive/folder/delete; add/update/delete/copy message; **temporary chat**
  (not persisted). Real DB in Project 3.
- `agentService.js` — **AI Agent Builder**: create/edit/duplicate/delete,
  name, avatar, personality, custom instructions, model, voice, memory toggle,
  tools, set default. Local-first; Project 3 server persistence.

## Implemented (started) — working now (local, verified build)
- **AI Agent Builder** module (Project 2 §3): full UI + local persistence.
- Foundations for **AI chat** (`chatService`, `llm`, streaming shape) — real
  streaming + provider keys in Project 3.
- Uses the single fixed **Aether Mystic** appearance; theme selection was removed.
- No redesign; everything stays in sidebar modules.

## NOT yet / requires Project 3 (honest)
Real AI chat backend + streaming, provider keys, markdown-rendered streaming,
web search, voice, real image generation, RAG/docs Q&A, real Software Studio
sandbox + builds + deploy, real Business/revenue/payments, real Cyber Lab
scanning, server persistence, auth, RLS, storage. Project 2 says "integrate
with backend created in Project 3 when its connection is configured."

## Project 3 backend status\n\nThe `backend-deploy` branch now includes Supabase email auth, an authenticated streaming AI proxy, RLS-scoped chat persistence, a quota function, and an initial schema migration. The initial and hardening migrations are applied, and the `chat` Edge Function is deployed. Add the server-side `LLM_API_KEY` before testing real AI responses. See [`BACKEND.md`](BACKEND.md).\n\n## Next in Project 2
Wire `chatService` + `llm.streamChat` into `Home`, add markdown rendering,
message actions (copy/edit/regenerate/save/stop/regenerate), rename/pin/archive
+ search + folders + history, temporary chat; functional Explore; Projects;
Library upload; Settings persistence. Keep green; don't fabricate.
