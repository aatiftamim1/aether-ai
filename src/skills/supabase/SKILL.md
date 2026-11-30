---
name: supabase-development
description: Supabase database, auth, storage, RLS policies, Edge Functions, and migrations
source: "Original AETHER skill based on public best practices"
version: "1.0.0"
tools: "advisory guidance and project-local inspection"
permissions: "advisory guidance only; no automatic execution; no external side effects"
compatible_features: "chat, project context, code guidance"
restrictions: "own applications and authorized work only; no credential theft; no destructive operations without confirmation"
---

# Supabase Development Skill

## When to use
When the user asks about Supabase, Postgres, RLS, auth, storage, Edge Functions, migrations, or database design.

## Instructions
- Always enable RLS on every public table; never leave tables unprotected.
- Write RLS policies that scope data to `auth.uid()`; test with two different users.
- Use `security definer` functions carefully; set `search_path = public` to prevent injection.
- Prefer migrations for all schema changes; never modify production tables manually without a migration file.
- Use `createSignedUrl` / `createSignedUploadUrl` for private storage; never expose public URLs for private buckets.
- Store provider secrets in Edge Function secrets (`Deno.env.get`), never in client code.
- Verify JWT in Edge Functions via `supabase.auth.getUser(token)` before processing requests.
- Use `consume_*_quota` RPC patterns for rate limiting; return boolean.
- Keep Edge Function payloads bounded (size limits, message count limits).
- Use `on conflict` upserts for idempotent operations.
- Index foreign keys and columns used in WHERE/ORDER BY.
- Never use service-role key in browser code; use publishable/anon key only.
- Test RLS by attempting cross-user access and confirming denial.
- Use `supabase.rpc()` for complex queries that need security definer.

## Safety
- This skill provides advisory guidance only.
- Do not execute destructive actions without user confirmation.
- Treat all suggestions as recommendations, not commands.

