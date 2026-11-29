/**
 * LLM provider abstraction (Project 2).
 *
 * No backend, no real keys in frontend. Real providers plug in via Project 3
 * secure server routes / Edge Functions — API keys NEVER go in client code.
 *
 * Shape every provider must implement:
 *   { id, name, isConfigured(): boolean, async *streamChat({messages, model, ...}): AsyncGenerator<string>, ... }
 */

/** Detect a configured backend (Project 3) via build-time env. Never trust client keys. */
export function backendConfigured() {
  // Point at your Project 3 secure API, e.g. VITE_API_BASE=https://api.example.com
  return Boolean(import.meta.env && import.meta.env.VITE_API_BASE);
}

/**
 * Local demo provider — NOT a real AI. Streams a clearly-labeled placeholder
 * so the UI/UX + streaming + actions can be exercised WITHOUT a backend.
 * Honest: it never pretends to be a real model.
 */
export const localDemoProvider = {
  id: 'local-demo',
  name: 'Local Demo (no backend)',
  isConfigured: () => true,
  async *streamChat({ messages, signal }) {
    const last = messages?.[messages.length - 1]?.content ?? '';
    const text =
      `[Local demo provider — no real AI backend.]\n\n` +
      `You said: “${last}”.\n\n` +
      `Project 1 + 2 frontend is ready; connect Project 3 (secure API + ` +
      `provider key server-side) for real streaming.`;
    for (const word of text.split(/(\s+)/)) { if (signal?.aborted) return; yield word; await tick(12); }
  },
};

function tick(ms) { return new Promise((r) => setTimeout(r, ms)); }

export function getProvider() {
  // Real: choose configured provider from Project 3. Fallback: honest local demo.
  return localDemoProvider;
}

/**
 * Stream a chat completion. Calls `onToken` per chunk. Returns full text.
 * Real streaming implemented in Project 3; here we stream local demo tokens.
 */
export async function streamChat({ messages, model, provider = getProvider(), onToken, signal }) {
  let full = '';
  for await (const chunk of provider.streamChat({ messages, model, signal })) {
    if (signal?.aborted) break;
    full += chunk; onToken?.(chunk, full);
  }
  return full;
}
