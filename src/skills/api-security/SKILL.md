---
name: api-security
description: Reviews REST and GraphQL APIs against the OWASP API Security Top 10. Covers BOLA, BFLA, authentication, rate limiting, SSRF, and mass assignment. Produces findings mapped to API1-API10 with remediation guidance.
tags: [appsec, api, rest, graphql, security]
source: "Original AETHER skill inspired by OWASP API Security Top 10:2023 (public standard)"
version: "1.0.0"
tools: "static review, OWASP/CWE references, structured reporting"
permissions: "read-only review and advisory guidance; active testing only with explicit written scope"
compatible_features: "chat, code review, secure coding guidance"
restrictions: "own applications, authorized systems, or legal bug bounty scope only; no unauthorized scanning, credential theft, or destructive actions"
---

# API Security Review — OWASP API Security Top 10:2023

## Safety Constraints
- Only analyze APIs the user owns or is authorized to test.
- Never generate exploit payloads for unauthorized targets.
- Provide defensive guidance and remediation.

## When to Use
- Reviewing REST or GraphQL API code
- Auditing OpenAPI/Swagger specifications
- Analyzing API endpoint security
- User asks "is my API secure?"

## Review Categories (API1-API10)
1. **API1 BOLA** (Broken Object Level Authorization) — Check if users can access other users' objects by changing IDs
2. **API2 Broken Authentication** — Weak tokens, missing auth, credential stuffing, JWT issues
3. **API3 Broken Object Property Level Authorization** — Mass assignment, excessive data exposure
4. **API4 Unrestricted Resource Consumption** — Missing rate limits, pagination, file size limits
5. **API5 BFLA** (Broken Function Level Authorization) — Admin endpoints accessible to regular users
6. **API6 Unrestricted Access to Sensitive Business Flows** — Automated abuse of business logic
7. **API7 SSRF** — User-controlled URLs reaching internal services
8. **API8 Security Misconfiguration** — CORS, verbose errors, missing security headers
9. **API9 Improper Inventory Management** — Shadow APIs, deprecated versions, debug endpoints
10. **API10 Unsafe Consumption of APIs** — Trusting third-party API responses without validation

## Process
1. Map all API endpoints and their methods
2. Check authentication on every endpoint
3. Verify authorization (object-level and function-level)
4. Review input validation and output filtering
5. Check rate limiting and resource consumption
6. Review error handling (no internal details leaked)
7. Verify CORS and security headers
8. Check for deprecated/shadow endpoints

## Output Format
For each finding:
- **API Category**: API1-API10
- **Severity**: Critical/High/Medium/Low
- **Endpoint**: Method + path
- **Description**: What the issue is
- **Remediation**: How to fix
- **Test**: How to verify the fix

## Defensive Recommendations
- Implement per-user rate limiting
- Use allowlists for input validation
- Filter response fields (never return full DB rows)
- Implement proper CORS (specific origins, not *)
- Use short-lived tokens with refresh
- Log all API access for audit trails