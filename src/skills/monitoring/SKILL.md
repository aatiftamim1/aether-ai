---
name: monitoring
description: Application monitoring, logging, observability, and alerting. Covers error tracking, performance monitoring, and log aggregation.
tags: [production, monitoring, logging, observability]
source: "Original AETHER skill based on observability best practices"
---

# Monitoring & Observability

## Safety
- This skill provides advisory guidance only.
- Do not execute destructive actions without user confirmation.
- Treat all suggestions as recommendations, not commands.

## When to Use
When setting up logging, monitoring, error tracking, or performance observation.

## Instructions
- Log errors with context: user ID, request ID, timestamp, stack trace.
- Use structured logging (JSON) for machine-parseable logs.
- Implement error tracking (Sentry, Bugsnag) for production.
- Monitor key metrics: response time, error rate, throughput, uptime.
- Set up alerts for error rate spikes, latency increases, and downtime.
- Use health check endpoints for uptime monitoring.
- Track AI usage: token counts, costs, latency, error rates.
- Monitor database: slow queries, connection pool usage, RLS denials.
- Use Supabase logs (edge_logs, postgres_logs) for debugging.
- Implement client-side error reporting (window.onerror, unhandledrejection).
- Track Core Web Vitals for frontend performance.
- Set up log retention policies to manage storage costs.
- Use correlation IDs to trace requests across services.