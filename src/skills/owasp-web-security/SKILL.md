---
name: owasp-web-security
description: Reviews web applications against the OWASP Top 10 vulnerability categories. Auto-invoked when reviewing web application code, server configurations, or when a user asks for a general security review. Produces structured findings with CWE references, severity ratings, and remediation guidance.
tags: [appsec, web, owasp, security]
source: "Original AETHER skill inspired by OWASP Top 10:2021 (public standard)"
version: "1.0.0"
tools: "static review, OWASP/CWE references, structured reporting"
permissions: "read-only review and advisory guidance; active testing only with explicit written scope"
compatible_features: "chat, code review, secure coding guidance"
restrictions: "own applications, authorized systems, or legal bug bounty scope only; no unauthorized scanning, credential theft, or destructive actions"
---

# OWASP Top 10:2021 — Web Application Security Review

## Safety Constraints
- Only analyze code, configurations, and applications the user owns or is authorized to test.
- Never generate exploit code for unauthorized targets.
- Provide defensive guidance and remediation, not attack payloads for real systems.

## When to Use
- Reviewing web application source code for security issues
- Auditing server configurations (headers, CORS, TLS)
- General security review of a web application
- User asks "is this secure?" or "find vulnerabilities"

## Review Categories (A01-A10)
1. **A01 Broken Access Control** — Check authorization on every endpoint, IDOR, path traversal, CORS misconfig
2. **A02 Cryptographic Failures** — Weak hashing, plaintext storage, missing TLS, hardcoded keys
3. **A03 Injection** — SQL, NoSQL, OS command, LDAP, XSS, template injection
4. **A04 Insecure Design** — Missing threat modeling, insecure defaults, lack of rate limiting
5. **A05 Security Misconfiguration** — Default creds, verbose errors, unnecessary features enabled
6. **A06 Vulnerable Components** — Outdated dependencies, known CVEs
7. **A07 Auth Failures** — Weak passwords, missing MFA, session fixation, credential stuffing
8. **A08 Software Integrity** — Unsigned updates, CI/CD compromise, deserialization
9. **A09 Logging Failures** — Missing audit logs, PII in logs, no alerting
10. **A10 SSRF** — Unvalidated URLs, internal network access via user input

## Output Format
For each finding:
- **Category**: A01-A10
- **CWE**: CWE identifier
- **Severity**: Critical/High/Medium/Low/Info
- **Location**: File and line
- **Description**: What the issue is
- **Remediation**: How to fix it
- **Verification**: How to confirm the fix

## Process
1. Identify the application type and tech stack
2. Scan for each OWASP category systematically
3. Map findings to CWE identifiers
4. Rate severity based on impact and exploitability
5. Provide specific, actionable remediation
6. Suggest verification steps

## Defensive Focus
- Always recommend defense-in-depth
- Suggest WAF rules, input validation, output encoding
- Recommend security headers (CSP, HSTS, X-Frame-Options)
- Suggest logging and monitoring improvements