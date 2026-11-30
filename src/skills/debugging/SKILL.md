---
name: debugging
description: Systematic debugging, error diagnosis, log analysis, and root cause identification
source: "Original AETHER skill based on public best practices"
version: "1.0.0"
tools: "advisory guidance and project-local inspection"
permissions: "advisory guidance only; no automatic execution; no external side effects"
compatible_features: "chat, project context, code guidance"
restrictions: "own applications and authorized work only; no credential theft; no destructive operations without confirmation"
---

# Debugging Skill

## When to use
When the user reports an error, crash, unexpected behavior, or asks to debug/fix something.

## Instructions
- Reproduce the issue first; do not guess the cause without evidence.
- Read error messages and stack traces carefully; identify the exact line and function.
- Check browser console, network tab, and server logs for clues.
- Use `console.error` / `console.warn` for diagnostic logging; remove before production.
- For React: check for TDZ (temporal dead zone) errors from `const`/`let` used before declaration in hooks.
- For Supabase: check RLS policies, JWT validity, and migration status.
- For Cloudflare: distinguish Pages failures from Workers failures; check build logs.
- Verify environment variables are set in both production and preview.
- Test the smallest possible reproduction; isolate variables.
- Use git bisect to find the commit that introduced a regression.
- Check for race conditions in async code; use refs to avoid stale closures.
- Validate assumptions: check actual DB state, not just code.
- Never claim a fix works without running tests or verifying the deployment.
- Report what was tested and what remains untested honestly.

## Safety
- This skill provides advisory guidance only.
- Do not execute destructive actions without user confirmation.
- Treat all suggestions as recommendations, not commands.

