---
name: cloudflare-development
description: Cloudflare Pages, Workers, deployments, environment variables, and edge configuration
source: "Original AETHER skill based on public best practices"
---

# Cloudflare Development Skill

## When to use
When the user asks about Cloudflare Pages, Workers, deployments, environment variables, or edge hosting.

## Instructions
- Use Cloudflare Pages for static frontend hosting with Git-based deployments.
- Set `VITE_` prefixed env vars for client-side configuration; they are inlined at build time.
- Keep build output directory as `dist` for Vite projects.
- Use Cloudflare Pages Functions only when server-side logic is needed at the edge.
- Do not create separate Workers builds for repos that only contain a frontend; disconnect unused Worker Git integrations.
- Verify deployments via the Cloudflare Pages check run on GitHub commits.
- Use preview URLs (`<hash>.<project>.pages.dev`) for per-commit verification.
- Store secrets in Cloudflare Pages environment variables (production + preview separately).
- Use `compatibility_date` and flags for Pages Functions.
- Monitor build logs for failures; distinguish Pages failures from Workers failures.
- Use custom domains via Cloudflare DNS with CNAME to the Pages project.
- Keep `_headers` and `_redirects` files in the build output for routing/headers.

## Safety
- This skill provides advisory guidance only.
- Do not execute destructive actions without user confirmation.
- Treat all suggestions as recommendations, not commands.

