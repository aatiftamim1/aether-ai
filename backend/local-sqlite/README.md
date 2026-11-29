# PROJECT 3 — AETHER AI Backend & Database (scaffold, NOT production)

**PROJECT 3 of 3** in the AETHER AI platform. Connected to **Project 1** (UI) +
**Project 2** (functions) — **not** a separate app. **Same platform.**

> ⚠️ **STATUS: UNVERIFIED SCAFFOLD.** NOT production-ready. NOT connected to any
> database. NOT tested against real PostgreSQL/Supabase. NO secrets included.
> NOT deployed. Real keys go in server env only. Nothing here is fake data — it's
> structure, not a running backend.

## Goal
Secure, scalable backend: **PostgreSQL + Supabase**, **Auth**, **RLS**, **APIs**,
**Storage**, **AI provider secure server**, **payments**, **jobs**, **memory**,
**audit**. Frontend Project 1/2 connect via `VITE_API_BASE` when configured.

## Recommended stack (Project 3 spec)
Next.js · TypeScript · PostgreSQL · Supabase (Auth/Storage/RLS/Edge Functions).
If a database already exists + works, **do not create a second one.**

## Layout
```
supabase/
  migrations/0001_init.sql     tables + FKs + indexes + RLS (skeleton; verify)
  functions/chat/index.ts      secure AI proxy (server key; NOT public) skeleton
docs/                          (see below)
.env.example                   NO real secrets
```

## What must be implemented (not done here)
Auth (register/login/reset/verify/logout/session/profile/delete + OAuth) · RLS ·
role-based access · DB tables · AI provider abstraction + secure keys +
streaming + usage/cost + rate limits · Chat APIs · Project/Software APIs ·
Storage (signed URLs) · Business/payments (+webhook verify, no client trust) ·
Cyber Lab (authorization + isolated workers + audit) · background jobs · memory ·
API docs · migrations · security tests. **See `../aether-ai/docs/PROJECT2.md`.**

## Honesty / safety
No secrets in repo. Never expose service-role keys to client. Never trust
frontend payment success. Verify webhooks. No unauthorized scanning. Isolated
execution for user code. **Build + verify on a real environment; not verified here.**
