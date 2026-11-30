---
name: business-logic
description: Business logic validation, workflow design, and domain modeling. Covers rules, state machines, and validation patterns.
tags: [business, logic, validation, workflow]
source: "Original AETHER skill based on domain-driven design principles"
version: "1.0.0"
tools: "advisory guidance and project-local inspection"
permissions: "advisory guidance only; no automatic execution; no external side effects"
compatible_features: "chat, project context, code guidance"
restrictions: "own applications and authorized work only; no credential theft; no destructive operations without confirmation"
---

# Business Logic

## Safety
- This skill provides advisory guidance only.
- Do not execute destructive actions without user confirmation.
- Treat all suggestions as recommendations, not commands.

## When to Use
When implementing business rules, workflows, validation, or domain models.

## Instructions
- Validate all business rules on the server; never trust client-side validation alone.
- Use state machines for complex workflows (pending → approved → completed).
- Implement idempotency for payment and critical operations.
- Use transactions for multi-step business operations.
- Define clear error messages for business rule violations.
- Implement audit logging for business-critical actions.
- Use domain-driven design: entities, value objects, aggregates.
- Keep business logic in services, not in UI components.
- Test business rules with edge cases and boundary values.
- Document business rules alongside code.
- Use event sourcing for audit trails when needed.
- Implement soft deletes for data that may need recovery.
- Validate permissions before executing business actions.