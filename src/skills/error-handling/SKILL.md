---
name: error-handling
description: Graceful error handling patterns. Covers error boundaries, user-friendly messages, retry logic, and logging.
tags: [frontend, backend, errors, resilience]
source: "Original AETHER skill based on error handling best practices"
version: "1.0.0"
tools: "advisory guidance and project-local inspection"
permissions: "advisory guidance only; no automatic execution; no external side effects"
compatible_features: "chat, project context, code guidance"
restrictions: "own applications and authorized work only; no credential theft; no destructive operations without confirmation"
---

# Error Handling

## Safety
- This skill provides advisory guidance only.
- Do not execute destructive actions without user confirmation.
- Treat all suggestions as recommendations, not commands.

## When to Use
When implementing error handling, debugging failures, or improving resilience.

## Instructions
- Use React Error Boundaries to catch render errors; show fallback UI.
- Never expose stack traces or internal details to users.
- Provide user-friendly error messages with actionable next steps.
- Log errors server-side with context (user ID, request ID, timestamp).
- Use try/catch around async operations; handle promise rejections.
- Implement retry logic with exponential backoff for transient failures.
- Distinguish user errors (4xx) from server errors (5xx).
- Use error codes for programmatic handling (e.g., AUTH_REQUIRED, RATE_LIMITED).
- Never swallow errors silently; at minimum, log them.
- Use toast notifications for user-facing errors.
- Implement fallback UI for failed data loads (retry button).
- Handle network errors gracefully (offline detection).
- Use `AbortController` for cancellable operations.
- Test error paths: simulate failures in tests.