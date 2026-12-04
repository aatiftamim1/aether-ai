import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const chat = read('../../supabase/functions/chat/index.ts');
const image = read('../../supabase/functions/image/index.ts');

describe('Edge Function security', () => {
  it('keeps JWT verification and RLS; no verify_jwt:false, no service-role in source', () => {
    for (const fn of [chat, image]) {
      expect(fn).toContain('supabase.auth.getUser(token)');
      expect(fn).toMatch(/Authentication required/);
      expect(fn).not.toMatch(/verify_jwt\s*:\s*false|verify_jwt=false/i);
      expect(fn).not.toMatch(/SUPABASE_SERVICE_ROLE_KEY|service_role\s*[:=]|sb_secret_/i);
      expect(fn).toContain('Authorization: `Bearer ${token}`');
      expect(fn).toContain("persistSession: false");
    }
  });

  it('does not trust caller-supplied apikey for the server Supabase client', () => {
    for (const fn of [chat, image]) {
      expect(fn).not.toMatch(/createClient\(supabaseUrl,\s*apiKey/);
      expect(fn).toContain("Deno.env.get('SUPABASE_ANON_KEY')");
      expect(fn).toContain('supabaseApiKey');
      // apikey header may still be accepted by platform, but never read for createClient.
      expect(fn).not.toContain("const apiKey = req.headers.get('apikey')");
    }
  });

  it('chat requires HTTPS provider (or http localhost), blocks provider-body leaks, restricts images', () => {
    expect(chat).toContain('Do not forward provider response bodies');
    expect(chat).not.toMatch(/body:\s*await upstream\.text\(\)/);
    expect(chat).toContain('parsedUrl.protocol');
    expect(chat).toContain("parsedUrl.hostname === 'localhost'");
    expect(chat).toContain('Remote URLs are intentionally');
    expect(chat).toContain('data:image');
    expect(chat).toContain('350_000');
    expect(chat).toContain('AbortSignal.timeout(90_000)');
  });

  it('validates each provider model tier before consuming quota', () => {
    const openCodeModelIdx = chat.indexOf("if (!validTiers.includes(modelTier)) return json({ error: 'Unsupported model tier' }, 400);");
    const openCodeQuotaIdx = chat.indexOf("await supabase.rpc('consume_chat_quota')", openCodeModelIdx);
    const naraModelIdx = chat.indexOf("if (!naraValidTiers.includes(naraModelTier)) return json({ error: 'Unsupported model tier', provider: 'nara-router' }, 400);");
    const naraQuotaIdx = chat.indexOf("const { data: naraAllowed, error: naraQuotaError } = await supabase.rpc('consume_chat_quota');");
    expect(openCodeModelIdx).toBeGreaterThan(-1);
    expect(openCodeQuotaIdx).toBeGreaterThan(openCodeModelIdx);
    expect(naraModelIdx).toBeGreaterThan(-1);
    expect(naraQuotaIdx).toBeGreaterThan(naraModelIdx);
  });

  it('image uses trusted OpenRouter HTTPS, no provider-body leaks, bounded base64', () => {
    expect(image).toContain("parsedUrl.protocol !== 'https:'");
    expect(image).toContain("parsedUrl.hostname !== 'openrouter.ai'");
    expect(image).toContain('Daily image limit reached');
    expect(image).toContain('20_000_000');
    expect(image).toContain('AbortSignal.timeout(120_000)');
    expect(image).not.toMatch(/body:\s*await upstream\.text\(\)/);
  });

  it('provider keys stay server-side', () => {
    for (const fn of [chat, image]) {
      expect(fn).toContain("Deno.env.get('LLM_API_KEY')");
      expect(fn).not.toMatch(/VITE_.*KEY|SUPABASE_SERVICE_ROLE_KEY/);
    }
  });
});
