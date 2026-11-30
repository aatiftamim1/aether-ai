---
name: github-workflow
description: Git branching, commits, pull requests, CI/CD, and GitHub Actions workflows
source: "Original AETHER skill based on public best practices"
version: "1.0.0"
tools: "advisory guidance and project-local inspection"
permissions: "advisory guidance only; no automatic execution; no external side effects"
compatible_features: "chat, project context, code guidance"
restrictions: "own applications and authorized work only; no credential theft; no destructive operations without confirmation"
---

# GitHub Workflow Skill

## When to use
When the user asks about Git, branches, commits, pull requests, GitHub Actions, CI/CD, or repository management.

## Instructions
- Use feature branches for changes; merge via pull requests with review.
- Write clear commit messages: `type(scope): description` (feat, fix, docs, refactor, perf, test).
- Keep commits atomic; one logical change per commit.
- Use GitHub Actions for CI: install, test, build, deploy.
- Set `concurrency` groups to cancel stale runs.
- Use `permissions: contents: read` to minimize token scope.
- Never commit secrets or API keys; use GitHub Secrets for sensitive values.
- Verify deployments via check runs before claiming success.
- Use `gh` CLI for PR/issue management when available.
- Keep the default branch stable; use `backend-deploy` or feature branches for work.
- Tag releases with semantic versioning.
- Use `.gitignore` for build artifacts, env files, and node_modules.
- Review migration files before applying; never auto-apply destructive DDL.

## Safety
- This skill provides advisory guidance only.
- Do not execute destructive actions without user confirmation.
- Treat all suggestions as recommendations, not commands.

