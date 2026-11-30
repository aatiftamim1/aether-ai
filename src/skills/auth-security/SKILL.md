---
name: auth-security
description: Authentication and authorization security review. Covers JWT, OAuth, session management, MFA, RBAC, and access control patterns.
tags: [security, auth, jwt, oauth, rbac, session]
source: "Original AETHER skill based on OWASP ASVS and OAuth 2.0 best practices (public standards)"
version: "1.0.0"
tools: "static review, OWASP/CWE references, structured reporting"
permissions: "read-only review and advisory guidance; active testing only with explicit written scope"
compatible_features: "chat, code review, secure coding guidance"
restrictions: "own applications, authorized systems, or legal bug bounty scope only; no unauthorized scanning, credential theft, or destructive actions"
---

# Authentication & Authorization Security

## Safety Constraints
- Only review auth systems the user owns or is authorized to audit.
- Never generate token forgery or bypass techniques for unauthorized targets.
- Focus on defensive improvements and secure patterns.

## When to Use
- Reviewing authentication flows
- Auditing JWT/OAuth implementations
- Checking session management
- User asks "is my auth secure?"

## Authentication Checklist
- Passwords hashed with bcrypt/argon2/scrypt (cost factor >= 10)
- No plaintext password storage or logging
- Account lockout after N failed attempts
- Secure password reset (time-limited, single-use tokens)
- MFA supported for sensitive operations
- No user enumeration (same error for wrong user vs wrong password)

## JWT Security
- Use strong signing algorithm (RS256 or ES256, not HS256 with weak secret)
- Short expiry (15 min access tokens, 7 day refresh)
- Validate all claims (iss, aud, exp, nbf)
- Never store sensitive data in JWT payload (it's base64, not encrypted)
- Use refresh token rotation
- Revoke tokens on logout (token blacklist or short expiry)
- Verify signature before trusting payload

## OAuth 2.0 Security
- Use Authorization Code flow with PKCE for public clients
- Validate state parameter to prevent CSRF
- Validate redirect_uri strictly (exact match)
- Use short-lived authorization codes
- Store tokens securely (httpOnly cookies or secure storage)
- Implement token revocation
- Scope permissions minimally

## Session Management
- Session IDs must be cryptographically random (>= 128 bits)
- Regenerate session ID on login (prevent fixation)
- Set secure, httpOnly, SameSite cookie flags
- Implement idle and absolute timeouts
- Invalidate sessions on password change
- Limit concurrent sessions per user

## Authorization Patterns
- **RBAC**: Role-based access control with least privilege
- **ABAC**: Attribute-based for complex rules
- **RLS**: Row-level security in database (Supabase/Postgres)
- Check authorization on every request (not just UI)
- Verify object ownership before access
- Use allowlists, not denylists

## Common Vulnerabilities
- IDOR (Insecure Direct Object Reference)
- Privilege escalation (horizontal and vertical)
- Missing function-level access control
- JWT none algorithm attack
- Token leakage in URLs/logs
- Session fixation
- CSRF (missing SameSite or tokens)

## Defensive Recommendations
- Implement RLS on all database tables
- Use short-lived tokens with refresh rotation
- Add rate limiting on auth endpoints
- Log authentication events for audit
- Implement account lockout and alerting
- Use secure cookie attributes (Secure, HttpOnly, SameSite)
- Validate JWTs server-side on every request