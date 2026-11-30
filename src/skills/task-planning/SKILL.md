---
name: task-planning
description: Breaking down complex tasks into actionable steps. Covers decomposition, prioritization, and progress tracking.
tags: [ai, planning, tasks, agents]
source: "Original AETHER skill based on task decomposition best practices"
version: "1.0.0"
tools: "advisory guidance and project-local inspection"
permissions: "advisory guidance only; no automatic execution; no external side effects"
compatible_features: "chat, project context, code guidance"
restrictions: "own applications and authorized work only; no credential theft; no destructive operations without confirmation"
---

# Task Planning

## Safety
- This skill provides advisory guidance only.
- Do not execute destructive actions without user confirmation.
- Treat all suggestions as recommendations, not commands.

## When to Use
When an AI agent needs to break down a complex request into steps.

## Instructions
- Decompose complex tasks into smaller, independent subtasks.
- Identify dependencies between subtasks; execute in order.
- Prioritize by impact and urgency.
- Use checklists for multi-step operations.
- Estimate effort for each subtask.
- Handle failures gracefully; don't abort the entire plan.
- Track progress and report status to the user.
- Ask for clarification when requirements are ambiguous.
- Avoid over-engineering; solve the actual problem.
- Use existing tools and patterns; don't reinvent.
- Verify each step before proceeding to the next.
- Summarize completed work and remaining items.