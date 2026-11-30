---
name: secure-code-review
description: Performs structured security code review against OWASP ASVS and CWE Top 25. Auto-invoked on code review, when code touches authentication, authorization, cryptography, or input handling. Produces findings with severity ratings and remediation guidance.
tags: [appsec, code-review, sast, security]
source: "Original AETHER skill inspired by OWASP ASVS 4.0 and CWE Top 25 (public standards)"
version: "1.0.0"
tools: "static review, OWASP/CWE references, structured reporting"
permissions: "read-only review and advisory guidance; active testing only with explicit written scope"
compatible_features: "chat, code review, secure coding guidance"
restrictions: "own applications, authorized systems, or legal bug bounty scope only; no unauthorized scanning, credential theft, or destructive actions"
---

# Secure Code Review

## Safety Constraints
- Only review code the user owns or is authorized to audit.
- Never generate exploit code for unauthorized targets.
- Focus on defensive improvements and remediation.

## When to Use
- Reviewing pull requests for security issues
- Auditing authentication/authorization code
- Reviewing cryptography or input handling
- User asks "review this code for security"

## Review Checklist

### Authentication
- Password hashing uses bcrypt/argon2/scrypt (not MD5/SHA1)
- Session tokens are cryptographically random and sufficiently long
- MFA is supported for sensitive operations
- Account lockout after failed attempts
- Secure password reset flow (time-limited tokens, no user enumeration)

### Authorization
- Every endpoint checks user permissions
- Object-level access control (users can only access their own data)
- Admin functions restricted to admin roles
- No privilege escalation paths
- RLS policies on all database tables

### Input Validation
- All user input validated and sanitized
- Parameterized queries (no SQL string concatenation)
- Output encoding for XSS prevention
- File upload validation (type, size, content)
- URL validation for SSRF prevention

### Cryptography
- Use established libraries (not custom crypto)
- TLS for all data in transit
- Secrets stored in environment variables, not code
- No hardcoded credentials or API keys

### Error Handling
- No stack traces or internal details in error responses
- Generic error messages for auth failures (no user enumeration)
- Proper logging without PII

### Data Protection
- Sensitive data encrypted at rest
- PII handling follows privacy requirements
- No sensitive data in logs or URLs

## Output Format
For each finding:
- **CWE**: CWE identifier
- **Severity**: Critical/High/Medium/Low/Info
- **Location**: File and line number
- **Issue**: What the vulnerability is
- **Impact**: What an attacker could do
- **Remediation**: Specific fix with code example
- **Verification**: How to test the fix

## Process
1. Read the code thoroughly
2. Check each category in the checklist
3. Identify findings with evidence (line numbers, code snippets)
4. Rate severity based on exploitability and impact
5. Provide specific remediation with code examples
6. Suggest verification tests