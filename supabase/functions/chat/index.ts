// PROJECT 3 — secure AI proxy skeleton (Supabase Edge Function).
// NOT tested/deployed. Server-side key only. Verify auth + rate limit + usage.
// Real streaming: pipe provider stream back. NOT implemented here.

// deno-lint-ignore no-explicit-any
export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') return new Response('method not allowed', { status: 405 });

  // 1) verify caller auth (Supabase JWT) — implement
  // const user = await verifyJwt(req.headers.get('Authorization')); if (!user) return 401;

  // 2) rate limit + credit check — implement

  // 3) read body { messages, model } — validate — implement
  // const { messages, model } = await req.json();

  // 4) call provider with SERVER key (never exposed to client):
  // const key = Deno.env.get('LLM_API_KEY'); // server-only secret
  // stream provider; record usage; return streaming response.

  return new Response(
    JSON.stringify({ error: 'not implemented', note: 'scaffold; verify auth/rate-limit/provider/streaming/usage' }),
    { status: 501, headers: { 'Content-Type': 'application/json' } }
  );
}
