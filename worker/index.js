// AETHER AI edge health Worker.
// This is a real, monitorable endpoint for the Cloudflare Workers build that is
// connected to this repository. The chat UI itself is hosted on Cloudflare Pages.

const SERVICE = 'aether-ai';
const VERSION = '1.0.0';

function json(body, status = 200) {
  return new Response(JSON.stringify(body, null, 2), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}

export default {
  async fetch(request, env = {}) {
    if (request.method !== 'GET') {
      return json({ ok: false, error: 'Method not allowed. Use GET.' }, 405);
    }

    const url = new URL(request.url);
    const service = env.SERVICE_NAME || SERVICE;

    if (url.pathname === '/health') {
      return json({
        ok: true,
        service,
        version: VERSION,
        time: new Date().toISOString(),
      });
    }

    if (url.pathname === '/' || url.pathname === '/index') {
      return json({
        service,
        version: VERSION,
        endpoints: ['GET /', 'GET /health'],
        note: 'AETHER AI UI is served by Cloudflare Pages; this Worker is its edge health endpoint.',
      });
    }

    return json({ ok: false, error: 'Not found.' }, 404);
  },
};
