---
name: edge-functions
description: Supabase Edge Functions (Deno) development. Covers authentication, request handling, secrets, CORS, and deployment.
tags: [supabase, edge-functions, deno, backend]
source: "Original AETHER skill based on Supabase Edge Functions documentation (public)"
version: "1.0.0"
tools: "advisory guidance and project-local inspection"
permissions: "advisory guidance only; no automatic execution; no external side effects"
compatible_features: "chat, project context, code guidance"
restrictions: "own applications and authorized work only; no credential theft; no destructive operations without confirmation"
---

# Supabase Edge Functions

## Safety
- This skill provides advisory guidance only.
- Do not execute destructive actions without user confirmation.
- Treat all suggestions as recommendations, not commands.

## When to Use
When building or debugging Supabase Edge Functions (Deno runtime).

## Instructions
- Verify JWT via `supabase.auth.getUser(token)` before processing requests.
- Read secrets via `Deno.env.get('SECRET_NAME')`; never hardcode.
- Set CORS headers for browser requests (Origin, methods, headers).
- Validate request body size and content type.
- Return appropriate HTTP status codes (400, 401, 403, 404, 429, 500, 502).
- Use `AbortSignal.timeout()` for upstream requests to prevent hanging.
- Stream responses for AI/chat (SSE format: `data: {...}\n\n`).
- Log errors server-side; never expose provider internals to client.
- Use `createClient` with the caller's JWT for RLS-scoped database access.
- Set `verify_jwt=true` on functions that require authentication.
- Handle OPTIONS preflight requests.
- Keep function code under size limits (Supabase has deployment size limits).
- Test locally with `supabase functions serve` before deploying.
- Use `import_map.json` for dependency management.