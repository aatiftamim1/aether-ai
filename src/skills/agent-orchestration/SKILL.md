---
name: agent-orchestration
description: Multi-agent coordination and orchestration patterns. Covers agent selection, context passing, and result aggregation.
tags: [ai, agents, orchestration, multi-agent]
source: "Original AETHER skill based on multi-agent system patterns"
version: "1.0.0"
tools: "advisory guidance and project-local inspection"
permissions: "advisory guidance only; no automatic execution; no external side effects"
compatible_features: "chat, project context, code guidance"
restrictions: "own applications and authorized work only; no credential theft; no destructive operations without confirmation"
---

# Agent Orchestration

## Safety
- This skill provides advisory guidance only.
- Do not execute destructive actions without user confirmation.
- Treat all suggestions as recommendations, not commands.

## When to Use
When building systems with multiple AI agents that need to coordinate.

## Instructions
- Define clear agent boundaries: each agent has one responsibility.
- Pass context between agents via structured data, not free text.
- Implement a coordinator agent that routes tasks to specialists.
- Use agent selection based on task type and required capabilities.
- Aggregate results from multiple agents into a coherent response.
- Handle agent failures: retry, fallback, or escalate.
- Track agent execution for debugging and audit.
- Implement timeouts for agent operations.
- Use shared memory/context for cross-agent communication.
- Avoid circular dependencies between agents.
- Test agent interactions with mock agents.
- Monitor agent performance and costs.