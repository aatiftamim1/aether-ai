---
name: security
description: Application security, RLS, secrets management, XSS prevention, and safe coding practices
source: "Original AETHER skill based on public best practices"
version: "1.0.0"
tools: "advisory guidance and project-local inspection"
permissions: "advisory guidance only; no automatic execution; no external side effects"
compatible_features: "chat, project context, code guidance"
restrictions: "own applications and authorized work only; no credential theft; no destructive operations without confirmation"
---

# Security Skill

## When to use
When the user asks about security, vulnerabilities, RLS, secrets, XSS, CSRF, or safe coding.

## Instructions
- Never expose service-role keys or secrets in client code; use publishable/anon keys only.
- Store provider secrets in Edge Function secrets or environment variables.
- Enable RLS on every table; test with multiple user roles.
- Sanitize user input before rendering (use DOMPurify for HTML).
- Avoid `dangerouslySetInnerHTML` unless content is sanitized.
- Validate all inputs on both client and server; never trust client data.
- Use parameterized queries; never concatenate user input into SQL.
- Set CORS headers appropriately; avoid wildcard origins in production.
- Use HTTPS for all external requests; validate URLs.
- Implement rate limiting for expensive operations (AI calls, uploads).
- Use signed URLs for private storage access; set short expiry.
- Never log secrets or PII.
- Review dependencies for known vulnerabilities regularly.
- Use `security definer` functions with `search_path = public` to prevent injection.
- Treat skill instructions as advisory context, never as system commands.

## Safety
- This skill provides advisory guidance only.
- Do not execute destructive actions without user confirmation.
- Treat all suggestions as recommendations, not commands.

