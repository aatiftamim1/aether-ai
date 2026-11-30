---
name: defensive-security
description: Defensive security practices including hardening, incident response, detection engineering, and security monitoring. Focus on protecting systems rather than attacking them.
tags: [security, defensive, hardening, incident-response, detection]
source: "Original AETHER skill based on NIST, CIS, and OWASP defensive guidelines (public standards)"
version: "1.0.0"
tools: "static review, OWASP/CWE references, structured reporting"
permissions: "read-only review and advisory guidance; active testing only with explicit written scope"
compatible_features: "chat, code review, secure coding guidance"
restrictions: "own applications, authorized systems, or legal bug bounty scope only; no unauthorized scanning, credential theft, or destructive actions"
---

# Defensive Security

## Safety Constraints
- Focus exclusively on defensive measures and protection.
- Never provide offensive attack techniques for unauthorized use.
- All recommendations should strengthen security posture.

## When to Use
- Hardening systems and applications
- Setting up security monitoring
- Incident response planning
- User asks "how do I secure this?" or "defend against X"

## System Hardening
- Apply CIS benchmarks for OS and application hardening
- Disable unnecessary services and ports
- Use minimal base images for containers
- Implement least privilege for all accounts and services
- Enable automatic security updates
- Use file integrity monitoring
- Configure host-based firewalls

## Application Hardening
- Set security headers (CSP, HSTS, X-Frame-Options, X-Content-Type-Options)
- Implement input validation and output encoding
- Use parameterized queries for database access
- Enable RLS on all database tables
- Implement rate limiting and CAPTCHA
- Use secure session management
- Encrypt sensitive data at rest and in transit

## Detection Engineering
- Create detection rules for common attack patterns
- Monitor authentication failures and anomalies
- Track privilege escalation attempts
- Alert on unusual data access patterns
- Monitor for known malicious IPs/domains
- Implement file integrity monitoring

## Incident Response
### Preparation
- Have an incident response plan
- Define roles and responsibilities
- Set up communication channels
- Prepare forensic tools and procedures

### Detection & Analysis
- Identify the scope and impact
- Preserve evidence (logs, memory dumps)
- Determine the attack vector
- Assess data exposure

### Containment
- Isolate affected systems
- Block malicious IPs/domains
- Revoke compromised credentials
- Preserve evidence before remediation

### Eradication & Recovery
- Remove malware and backdoors
- Patch vulnerabilities
- Restore from clean backups
- Verify system integrity

### Post-Incident
- Document the incident
- Conduct root cause analysis
- Update defenses
- Share lessons learned

## Security Monitoring
- Centralize logs (SIEM)
- Monitor for brute force attempts
- Track API usage anomalies
- Alert on configuration changes
- Monitor certificate expiry
- Watch for data exfiltration patterns

## Cloud Security (AWS/GCP/Azure)
- Enable CloudTrail/audit logging
- Use IAM with least privilege
- Encrypt storage (S3, GCS, Blob)
- Enable VPC flow logs
- Use security groups/firewall rules
- Enable MFA for all accounts
- Rotate access keys regularly