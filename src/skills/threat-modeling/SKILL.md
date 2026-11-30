---
name: threat-modeling
description: Systematic threat modeling using STRIDE and DREAD methodologies. Identifies attack vectors, trust boundaries, and mitigation strategies for applications and systems.
tags: [appsec, threat-modeling, stride, dread, security]
source: "Original AETHER skill inspired by Microsoft STRIDE and OWASP threat modeling (public methodologies)"
version: "1.0.0"
tools: "static review, OWASP/CWE references, structured reporting"
permissions: "read-only review and advisory guidance; active testing only with explicit written scope"
compatible_features: "chat, code review, secure coding guidance"
restrictions: "own applications, authorized systems, or legal bug bounty scope only; no unauthorized scanning, credential theft, or destructive actions"
---

# Threat Modeling

## Safety Constraints
- Only model threats for systems the user owns or is authorized to assess.
- Provide defensive recommendations, not attack playbooks for unauthorized targets.

## When to Use
- Designing a new application or feature
- Reviewing architecture for security risks
- User asks "what could go wrong?" or "threat model this"
- Before deploying to production

## STRIDE Methodology
For each component, check:
1. **S**poofing — Can an attacker pretend to be someone else?
2. **T**ampering — Can data be modified in transit or at rest?
3. **R**epudiation — Can actions be denied without proof?
4. **I**nformation Disclosure — Can sensitive data be exposed?
5. **D**enial of Service — Can the service be made unavailable?
6. **E**levation of Privilege — Can a user gain unauthorized access?

## Process
1. **Identify assets** — What data/systems need protection?
2. **Draw data flow diagram** — Components, data stores, external entities, trust boundaries
3. **Identify threats** — Apply STRIDE to each element
4. **Rate risks** — Use DREAD: Damage, Reproducibility, Exploitability, Affected users, Discoverability
5. **Define mitigations** — For each threat, propose a countermeasure
6. **Validate** — Review with stakeholders, update as system evolves

## DREAD Scoring (1-10 each)
- **D**amage potential: How bad if exploited?
- **R**eproducibility: How easy to reproduce?
- **E**xploitability: How easy to exploit?
- **A**ffected users: How many users impacted?
- **D**iscoverability: How easy to discover?

Risk = (D + R + E + A + D) / 5

## Trust Boundaries
- Client ↔ Server
- Server ↔ Database
- Server ↔ External APIs
- User ↔ Admin
- Public ↔ Private network

## Output Format
For each threat:
- **Component**: What is affected
- **Threat**: STRIDE category + description
- **Risk**: DREAD score
- **Mitigation**: Specific countermeasure
- **Status**: Mitigated / Accepted / Transferred

## Common Mitigations
- Authentication → MFA, strong passwords, account lockout
- Authorization → RLS, RBAC, least privilege
- Input validation → Allowlists, parameterized queries
- Encryption → TLS in transit, AES at rest
- Logging → Audit trails, anomaly detection
- Rate limiting → Per-user quotas, CAPTCHA