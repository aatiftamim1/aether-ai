---
name: streaming-responses
description: Server-Sent Events (SSE) and streaming response patterns for real-time AI output and live data.
tags: [frontend, backend, streaming, sse, realtime]
source: "Original AETHER skill based on SSE and Fetch API standards (public)"
version: "1.0.0"
tools: "advisory guidance and project-local inspection"
permissions: "advisory guidance only; no automatic execution; no external side effects"
compatible_features: "chat, project context, code guidance"
restrictions: "own applications and authorized work only; no credential theft; no destructive operations without confirmation"
---

# Streaming Responses (SSE)

## Safety
- This skill provides advisory guidance only.
- Do not execute destructive actions without user confirmation.
- Treat all suggestions as recommendations, not commands.

## When to Use
When implementing real-time AI output, live data feeds, or progressive loading.

## Instructions
- Use `text/event-stream` content type for SSE responses.
- Format events as `data: {json}\n\n`; use `[DONE]` to signal completion.
- Client: use `ReadableStream` + `TextDecoder` to parse chunks incrementally.
- Handle partial lines: buffer incomplete data, process complete lines.
- Process the last buffered chunk after stream ends (providers may omit final newline).
- Implement abort/cancellation via `AbortController` and `signal`.
- Set `Cache-Control: no-cache, no-transform` and `X-Accel-Buffering: no`.
- Handle errors mid-stream: send error event, then close.
- Use `stream_options: { include_usage: true }` for token counting.
- Set reasonable timeouts (90s for AI requests).
- Show typing indicator while streaming; remove on completion.
- Update UI per token for responsive feel.
- Handle network interruptions: retry with exponential backoff.