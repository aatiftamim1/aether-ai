---
name: bug-bounty-methodology
description: Structured methodology for legal bug bounty hunting and vulnerability research. Covers reconnaissance, vulnerability identification, exploitation (authorized only), and responsible disclosure.
tags: [security, bug-bounty, pentest, recon, disclosure]
source: "Original AETHER skill based on public bug bounty methodologies and OWASP testing guide"
version: "1.0.0"
tools: "static review, OWASP/CWE references, structured reporting"
permissions: "read-only review and advisory guidance; active testing only with explicit written scope"
compatible_features: "chat, code review, secure coding guidance"
restrictions: "own applications, authorized systems, or legal bug bounty scope only; no unauthorized scanning, credential theft, or destructive actions"
---

# Bug Bounty Methodology

## Safety Constraints (CRITICAL)
- **ONLY** test targets that are explicitly in-scope for a legal bug bounty program.
- **NEVER** test unauthorized systems, even if they appear vulnerable.
- **ALWAYS** follow the program's rules of engagement (ROE).
- **NEVER** access, modify, or exfiltrate data beyond what is needed to prove the vulnerability.
- **ALWAYS** practice responsible disclosure; never publicly disclose before the vendor fixes the issue.
- If a target is out of scope, STOP immediately and report the scope issue.

## When to Use
- User has a legal bug bounty program scope
- User asks about bug bounty methodology or vulnerability hunting
- User wants to test their own application
- User is preparing for a CTF or authorized pentest

## Methodology

### Phase 1: Reconnaissance (Passive)
- Read the program scope and rules carefully
- Identify in-scope domains, IPs, and applications
- Gather public information: DNS records, subdomains, tech stack
- Review public source code (if open source)
- Check for leaked credentials or sensitive data in public repos
- Map the application's functionality and user roles

### Phase 2: Reconnaissance (Active — Authorized Only)
- Port scanning of in-scope IPs
- Subdomain enumeration
- Technology fingerprinting
- Directory/file discovery
- API endpoint enumeration
- Review JavaScript for hidden endpoints and secrets

### Phase 3: Vulnerability Identification
- Test authentication (bypass, brute force, session management)
- Test authorization (IDOR, BOLA, privilege escalation)
- Test input validation (XSS, SQLi, SSRF, command injection)
- Test business logic (race conditions, price manipulation)
- Test file upload (type bypass, path traversal)
- Test API security (mass assignment, rate limiting)

### Phase 4: Exploitation (Minimal)
- Prove the vulnerability with minimal impact
- Do NOT access other users' data
- Do NOT modify or delete data
- Document exact reproduction steps
- Capture evidence (screenshots, HTTP requests)

### Phase 5: Reporting
- Clear title describing the vulnerability
- Severity rating (CVSS)
- Affected endpoint/component
- Step-by-step reproduction
- Impact assessment
- Suggested remediation
- Evidence (screenshots, request/response)

### Phase 6: Responsible Disclosure
- Submit via the program's official channel
- Follow up on triage
- Do not publicly disclose until resolved
- Respect embargo periods

## Tools (for authorized use only)
- Burp Suite (intercepting proxy)
- OWASP ZAP (automated scanning)
- Nuclei (template-based scanning)
- ffuf (fuzzing)
- subfinder (subdomain enumeration)
- httpx (HTTP probing)
- Nmap (port scanning)

## Common Vulnerability Types
- XSS (Reflected, Stored, DOM)
- SQL Injection
- SSRF
- IDOR / BOLA
- Authentication bypass
- CSRF
- Open redirect
- File upload vulnerabilities
- Race conditions
- Business logic flaws