---
name: deployment
description: Deployment strategies and production release practices. Covers CI/CD, environment management, rollback, and release verification.
tags: [devops, deployment, ci-cd, production]
source: "Original AETHER skill based on deployment best practices"
version: "1.0.0"
tools: "advisory guidance and project-local inspection"
permissions: "advisory guidance only; no automatic execution; no external side effects"
compatible_features: "chat, project context, code guidance"
restrictions: "own applications and authorized work only; no credential theft; no destructive operations without confirmation"
---

# Deployment

## When to Use
When deploying applications, setting up CI/CD, or managing releases.

## Instructions
- Use automated CI/CD pipelines for consistent deployments.
- Separate environments: development, staging, production.
- Use environment variables for configuration; never hardcode secrets.
- Implement health checks and readiness probes.
- Use blue-green or canary deployments for zero-downtime releases.
- Implement rollback procedures for failed deployments.
- Verify deployments via smoke tests after release.
- Use feature flags for gradual rollouts.
- Monitor error rates after deployment; auto-rollback on spikes.
- Keep deployment artifacts immutable (Docker images, build outputs).
- Document deployment procedures and runbooks.
- Test deployment process in staging before production.
- Use infrastructure as code (Terraform, CloudFormation) for reproducibility.
- Set up alerts for deployment failures.