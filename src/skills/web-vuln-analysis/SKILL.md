---
name: web-vuln-analysis
description: Web vulnerability analysis covering XSS, SQLi, SSRF, CSRF, path traversal, command injection, and open redirect. For authorized testing and defensive review only.
tags: [security, web, xss, sqli, ssrf, injection]
source: "Original AETHER skill based on OWASP and PortSwigger research (public knowledge)"
version: "1.0.0"
tools: "static review, OWASP/CWE references, structured reporting"
permissions: "read-only review and advisory guidance; active testing only with explicit written scope"
compatible_features: "chat, code review, secure coding guidance"
restrictions: "own applications, authorized systems, or legal bug bounty scope only; no unauthorized scanning, credential theft, or destructive actions"
---

# Web Vulnerability Analysis

## Safety Constraints (CRITICAL)
- **ONLY** analyze applications the user owns or is authorized to test.
- **NEVER** provide exploit payloads for unauthorized targets.
- Focus on detection, understanding, and remediation.
- Always recommend defensive measures alongside vulnerability descriptions.

## When to Use
- Reviewing web application code for common vulnerabilities
- User asks "how does XSS/SQLi/SSRF work?"
- Security review of a web application
- Educational purposes about web security

## Vulnerability Categories

### Cross-Site Scripting (XSS)
- **Reflected**: User input reflected in response without encoding
- **Stored**: User input stored and displayed to other users
- **DOM-based**: Client-side JavaScript processes untrusted data
- **Remediation**: Output encoding (HTML, JS, URL, CSS contexts), CSP headers, input validation

### SQL Injection (SQLi)
- **In-band**: Error-based or union-based data extraction
- **Blind**: Boolean-based or time-based inference
- **Out-of-band**: DNS or HTTP exfiltration
- **Remediation**: Parameterized queries, ORM, input validation, least-privilege DB user

### Server-Side Request Forgery (SSRF)
- Attacker-controlled URL fetched by server
- Can reach internal services, cloud metadata (169.254.169.254)
- **Remediation**: URL allowlisting, block private IPs, disable redirects, validate schemes

### Cross-Site Request Forgery (CSRF)
- Unauthorized actions performed via authenticated user's session
- **Remediation**: CSRF tokens, SameSite cookies, Origin/Referer validation

### Path Traversal
- `../` sequences to access files outside intended directory
- **Remediation**: Canonicalize paths, validate against allowlist, use chroot/jail

### Command Injection
- User input passed to OS commands without sanitization
- **Remediation**: Avoid shell commands, use allowlists, parameterized APIs

### Open Redirect
- User-controlled redirect URL not validated
- **Remediation**: Allowlist redirect destinations, validate against known paths

### Mass Assignment
- User can set fields they shouldn't (e.g., isAdmin)
- **Remediation**: Allowlist writable fields, use DTOs

## Analysis Process
1. Identify input points (URL params, headers, body, cookies)
2. Trace data flow from input to output/sink
3. Check for validation, sanitization, encoding
4. Assess impact if vulnerability exists
5. Provide specific remediation

## Output Format
For each finding:
- **Type**: XSS/SQLi/SSRF/etc.
- **Location**: File, function, line
- **Input**: How attacker controls the input
- **Sink**: Where the input is used unsafely
- **Impact**: What attacker could achieve
- **Remediation**: Specific fix with code example
- **CWE**: Relevant CWE identifier