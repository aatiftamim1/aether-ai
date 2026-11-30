---
name: postgres-sql
description: PostgreSQL query optimization, indexing, schema design, and advanced SQL patterns. Covers performance tuning and best practices.
tags: [database, postgres, sql, optimization]
source: "Original AETHER skill based on PostgreSQL documentation (public)"
---

# PostgreSQL & SQL

## Safety
- This skill provides advisory guidance only.
- Do not execute destructive actions without user confirmation.
- Treat all suggestions as recommendations, not commands.

## When to Use
When writing queries, designing schemas, or optimizing database performance.

## Instructions
- Use parameterized queries; never concatenate user input into SQL.
- Index columns used in WHERE, JOIN, ORDER BY, and foreign keys.
- Use `EXPLAIN ANALYZE` to identify slow queries.
- Prefer `EXISTS` over `IN` for subqueries; prefer JOINs over correlated subqueries.
- Use `LIMIT` and pagination for large result sets.
- Use appropriate data types (uuid, timestamptz, jsonb, text).
- Use `jsonb` for flexible schemas; index with GIN for containment queries.
- Avoid `SELECT *`; specify needed columns.
- Use transactions for multi-statement operations.
- Use `ON CONFLICT` for upserts.
- Normalize data to reduce redundancy; denormalize only for read performance.
- Use partial indexes for filtered queries.
- Monitor slow queries with `pg_stat_statements`.
- Use connection pooling (PgBouncer) for high-traffic apps.