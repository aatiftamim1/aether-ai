---
name: rls-design
description: Row-Level Security (RLS) design patterns for Supabase/Postgres. Covers policy design, testing, and common pitfalls.
tags: [database, rls, security, supabase, postgres]
source: "Original AETHER skill based on Supabase RLS documentation (public)"
version: "1.0.0"
tools: "advisory guidance and project-local inspection"
permissions: "advisory guidance only; no automatic execution; no external side effects"
compatible_features: "chat, project context, code guidance"
restrictions: "own applications and authorized work only; no credential theft; no destructive operations without confirmation"
---

# Row-Level Security (RLS) Design

## Safety
- This skill provides advisory guidance only.
- Do not execute destructive actions without user confirmation.
- Treat all suggestions as recommendations, not commands.

## When to Use
When designing database access control, writing RLS policies, or debugging permission issues.

## Instructions
- Enable RLS on every public table: `ALTER TABLE x ENABLE ROW LEVEL SECURITY`.
- Default deny: no policies = no access. Add policies to grant access.
- Scope all policies to `auth.uid()`: `USING (user_id = auth.uid())`.
- Use `FOR ALL` for owner policies; separate SELECT/INSERT/UPDATE/DELETE for fine-grained control.
- Test with multiple users: create test accounts and verify isolation.
- Use `security definer` functions for cross-table checks (e.g., `has_owner()`).
- Set `search_path = public` in security definer functions to prevent injection.
- Never use `USING (true)` on sensitive tables (allows all rows).
- Use `WITH CHECK` for INSERT/UPDATE to validate new data.
- Test edge cases: null user, expired session, wrong user ID.
- Use `auth.uid()` not `current_user` (which is the DB role, not the app user).
- Index columns used in RLS policies for performance.
- Document each policy's purpose and the role it serves.
- Review policies after schema changes (new columns may expose data).