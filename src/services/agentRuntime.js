// Real multi-step AI agent runtime. No mocked/fake AI. Tools execute real
// Supabase/Storage/provider actions under the signed-in user's RLS context.
import { agentChat, getProvider } from './llm.js';
import { generateImage } from './imageService.js';
import { getActiveMemoryContext } from './memoryService.js';
import { readAttachmentContent } from './attachmentService.js';
import { createProject, addProjectFile } from './projectService.js';

export const AGENT_TOOL_NAMES = ['web_search', 'image_gen', 'create_project', 'read_file', 'memory', 'calculator'];

export const AGENT_TOOL_SCHEMAS = [
  { type: 'function', function: { name: 'web_search', description: 'Research current information with the configured real AI provider web-search. Use for current facts and cite uncertainty.', parameters: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'], additionalProperties: false } } },
  { type: 'function', function: { name: 'image_gen', description: 'Generate a real image with the configured image provider. Returns a data URL. Never claims success on error.', parameters: { type: 'object', properties: { prompt: { type: 'string' }, aspectRatio: { type: 'string', enum: ['1:1','3:2','2:3','4:3','3:4','16:9','9:16','21:9'] } }, required: ['prompt'], additionalProperties: false } } },
  { type: 'function', function: { name: 'create_project', description: 'Create a real signed-in-user project and upload generated source files to private project-files storage. No fake project.', parameters: { type: 'object', properties: { name: { type: 'string' }, instructions: { type: 'string' }, files: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, content: { type: 'string' }, type: { type: 'string' } }, required: ['name','content'], additionalProperties: false } } }, required: ['name'], additionalProperties: false } } },
  { type: 'function', function: { name: 'read_file', description: 'Read an attached file that is already part of this conversation. Returns extracted text or image data where available.', parameters: { type: 'object', properties: { name: { type: 'string' }, id: { type: 'string' } }, additionalProperties: false } } },
  { type: 'function', function: { name: 'memory', description: 'Read saved user memory context. Memory is user-managed and RLS-scoped.', parameters: { type: 'object', properties: {}, additionalProperties: false } } },
  { type: 'function', function: { name: 'calculator', description: 'Evaluate a basic arithmetic expression safely (+ - * / % parentheses). No code execution.', parameters: { type: 'object', properties: { expression: { type: 'string' } }, required: ['expression'], additionalProperties: false } } },
];


function explicitCalculation(goal) {
  const match = String(goal || '').match(/\b(?:calculate|compute|solve|what is|what's|how much is)\s+([0-9][0-9\s().+\-*/%]*[0-9)])/i);
  if (!match) return null;
  const expression = match[1].trim();
  try { return { expression, value: safeCalculate(expression) }; }
  catch { return null; }
}

function needsUnsupportedTool(goal) {
  return /\b(?:search the web|web search|browse|latest news|create (?:a )?project|generate (?:an )?image|image generation|run (?:a )?scan|scan (?:this|the|my)|read (?:this|the) file|analy[sz]e (?:this|the) file)\b/i.test(String(goal || ''));
}

// Safe arithmetic only; never eval. Rejects anything not a number/operator.
export function safeCalculate(expression) {
  const s = String(expression || '').trim();
  if (!s || s.length > 500) throw new Error('Invalid expression.');
  let i = 0;
  const peek = () => s[i];
  const ws = () => { while (/\s/.test(peek() || '')) i++; };
  function parseExpr() { let v = parseTerm(); for (;;) { ws(); const op = peek(); if (op !== '+' && op !== '-') return v; i++; const r = parseTerm(); v = op === '+' ? v + r : v - r; } }
  function parseTerm() { let v = parseUnary(); for (;;) { ws(); const op = peek(); if (op !== '*' && op !== '/' && op !== '%') return v; i++; const r = parseUnary(); v = op === '*' ? v * r : op === '/' ? v / r : v % r; } }
  function parseUnary() { ws(); if (peek() === '+') { i++; return parseUnary(); } if (peek() === '-') { i++; return -parseUnary(); } return parsePrimary(); }
  function parsePrimary() { ws(); if (peek() === '(') { i++; const v = parseExpr(); ws(); if (peek() !== ')') throw new Error('Unbalanced parentheses.'); i++; return v; } const start = i; if (peek() === '.' || /[0-9]/.test(peek() || '')) { while (/[0-9.]/.test(peek() || '')) i++; const num = Number(s.slice(start, i)); if (!Number.isFinite(num)) throw new Error('Invalid number.'); return num; } throw new Error('Only arithmetic expressions are allowed.'); }
  const result = parseExpr(); ws(); if (i !== s.length) throw new Error('Unsupported expression.'); if (!Number.isFinite(result)) throw new Error('Non-finite result.'); return result;
}

function parseArgs(call) {
  try { const raw = call?.function?.arguments || '{}'; const parsed = typeof raw === 'string' ? JSON.parse(raw || '{}') : raw; return parsed && typeof parsed === 'object' ? parsed : {}; }
  catch { throw new Error('Tool arguments must be valid JSON.'); }
}

async function executeTool(name, args, ctx) {
  if (!AGENT_TOOL_NAMES.includes(name)) throw new Error(`Unsupported tool: ${name}`);
  if (name === 'calculator') return { result: safeCalculate(args.expression) };
  if (name === 'memory') return { context: await getActiveMemoryContext() };
  if (name === 'read_file') {
    const atts = ctx.attachments || [];
    const a = atts.find((x) => (args.id && (x.id === args.id || x.storage_path === args.id)) || (args.name && x.name === args.name)) || atts[0];
    if (!a) return { error: 'No matching attachment.' };
    const content = await readAttachmentContent(a);
    return { name: a.name, text: content?.text || null, hasImage: Boolean(content?.dataUrl), contentTruncated: Boolean(content?.text && content.text.length > 15000), excerpt: content?.text ? content.text.slice(0, 15000) : null };
  }
  if (name === 'web_search') {
    const query = String(args.query || '').trim(); if (!query) return { error: 'query required' };
    const r = await agentChat({ messages: [{ role: 'user', content: query }], model: ctx.model, tools: [], webSearch: true, signal: ctx.signal });
    const content = r?.choices?.[0]?.message?.content || '';
    return { query, content }; // real provider output; empty stays empty
  }
  if (name === 'image_gen') {
    const prompt = String(args.prompt || '').trim(); if (!prompt) return { error: 'prompt required' };
    const img = await generateImage({ prompt, aspectRatio: args.aspectRatio || '1:1' });
    return { imageDataUrl: img.imageDataUrl, model: img.model, cost: img.cost ?? null };
  }
  if (name === 'create_project') {
    const name = String(args.name || 'Aether project').trim().slice(0, 120);
    const project = await createProject({ name, instructions: String(args.instructions || '').slice(0, 4000), notes: 'Created by Aether real agent.' });
    const files = [];
    for (const f of Array.isArray(args.files) ? args.files.slice(0, 50) : []) {
      const fileName = String(f?.name || 'index.html').replace(/[^a-zA-Z0-9._/-]/g, '_').slice(0, 160) || 'index.html';
      const content = String(f?.content || ''); if (!content) continue;
      const file = new File([content], fileName.split('/').pop(), { type: f?.type || (fileName.endsWith('.html') ? 'text/html' : fileName.endsWith('.css') ? 'text/css' : fileName.endsWith('.js') ? 'text/javascript' : 'text/plain') });
      const saved = await addProjectFile(project.id, file); files.push(saved);
    }
    return { project: { id: project.id, name: project.name }, files };
  }
  throw new Error(`Unsupported tool: ${name}`);
}

export async function runAgent({ goal, history = [], model, agent = null, temperature, signal, attachments = [], onEvent, maxSteps = 8, webSearch = false, workflow = null }) {
  const provider = getProvider();
  const modelToUse = agent?.model || model;
  const selected = agent ? (Array.isArray(agent.tools) ? agent.tools : []) : null; // null = default agent: all real tools
  const requested = selected === null ? AGENT_TOOL_NAMES : selected;
  const aliases = { image_gen: 'image_gen', web_search: 'web_search', code: 'create_project', create_project: 'create_project', read_file: 'read_file', memory: 'memory', calculator: 'calculator' };
  const enabled = AGENT_TOOL_NAMES.filter((n) => requested.some((r) => (aliases[r] || r) === n));
  const tools = AGENT_TOOL_SCHEMAS.filter((t) => enabled.includes(t.function.name));
  const sys = [
    `[Active agent: ${agent?.name || 'Aether Agent'}]`,
    agent?.personality ? `Personality: ${agent.personality}` : '',
    agent?.instructions ? `Instructions: ${agent.instructions}` : '',
    'You are a real AI agent. Understand the goal, plan, call tools when needed, inspect tool results, recover from tool errors, and finish the task end-to-end.',
    'Never claim a tool succeeded if it returned an error. Never invent files, web results, images, projects, citations, or provider responses.',
    'Use available tools. Do not request unsupported capabilities. Keep provider keys/secrets out of output.',
    workflow ? `[Workflow]\n${workflow}\n[End workflow]` : '',
  ].filter(Boolean).join('\n');
  const messages = [{ role: 'user', content: `[Agent instructions]\n${sys}\n[End agent instructions]\n\n[Goal]\n${goal}` }, ...history.filter((m) => (m.role === 'user' || m.role === 'assistant') && String(m.content || '').trim()).map((m) => ({ role: m.role, content: m.content }))];
  // A saved custom agent's model actually controls provider routing. Fall back
  // to the composer model only when no agent-specific model is set.
  const ctx = { model: modelToUse, signal, attachments };

  if (provider.id === 'cloudflare-workers-ai' && enabled.includes('calculator')) {
    const calc = explicitCalculation(goal);
    if (calc) {
      const result = { expression: calc.expression, result: calc.value };
      onEvent?.({ type: 'tool', name: 'calculator', ok: true, result });
      return { content: `Calculation: ${calc.value}`, messages, steps: 0, toolResults: [{ role: 'tool', name: 'calculator', content: JSON.stringify(result) }], deterministicFallback: true };
    }
  }
  if (provider.id === 'cloudflare-workers-ai' && enabled.includes('memory') && /\b(?:what do you remember|show (?:my )?memory|my saved memory|memory context)\b/i.test(String(goal || ''))) {
    const memory = await getActiveMemoryContext();
    return { content: memory ? `Saved memory context:\n${memory}` : 'No active saved memory context was available.', messages, steps: 0, toolResults: [], deterministicFallback: true };
  }
  if (provider.id === 'cloudflare-workers-ai' && enabled.includes('read_file') && attachments.length && /\b(?:read|summari[sz]e|inspect|analy[sz]e)\b/i.test(String(goal || ''))) {
    const attachment = attachments[attachments.length - 1];
    const file = await readAttachmentContent(attachment);
    const text = String(file?.text || '');
    if (text) return { content: `Attachment: ${attachment.name || 'file'}\n\n${text.slice(0, 15000)}${text.length > 15000 ? '\n\n[File excerpt truncated]' : ''}`, messages, steps: 0, toolResults: [], deterministicFallback: true };
  }

  for (let step = 0; step < maxSteps; step++) {
    const res = await agentChat({ messages, model: modelToUse, tools, toolChoice: 'auto', temperature, signal, webSearch, provider });
    const msg = res?.choices?.[0]?.message || {};
    if (res?.providerCapabilities?.toolCalling === false) {
      let content = typeof msg.content === 'string' ? msg.content : '';
      if (needsUnsupportedTool(goal)) {
        content += '\n\nCapability notice: this free Cloudflare model currently supports text responses only. Web search, image generation, project creation, and autonomous tool-calling are not available through this provider. No paid fallback was used.';
      }
      return { content, messages, steps: step + 1, toolResults: [], providerCapabilities: res.providerCapabilities, unsupportedTools: needsUnsupportedTool(goal) };
    }
    const toolCalls = Array.isArray(msg.tool_calls) ? msg.tool_calls : [];
    messages.push({ role: 'assistant', content: typeof msg.content === 'string' ? msg.content : null, ...(toolCalls.length ? { tool_calls: toolCalls } : {}) });
    onEvent?.({ type: 'model', step, content: msg.content || '', toolCalls });
    if (!toolCalls.length) return { content: typeof msg.content === 'string' ? msg.content : '', messages, steps: step + 1, toolResults: messages.filter((m) => m.role === 'tool') };

    for (const call of toolCalls) {
      const name = call?.function?.name;
      let result;
      try {
        result = await executeTool(name, parseArgs(call), ctx);
        onEvent?.({ type: 'tool', name, ok: true, result });
      } catch (error) {
        result = { error: error?.message || String(error), ok: false };
        onEvent?.({ type: 'tool', name, ok: false, error: result.error });
      }
      messages.push({ role: 'tool', tool_call_id: call.id, name, content: JSON.stringify(result) });
    }
  }
  // Bound tools; make one final no-tools synthesis request, not fake success.
  const final = await agentChat({ messages: [...messages, { role: 'user', content: 'Tool budget reached. Summarize actual results, errors, and anything incomplete. Do not claim success without evidence.' }], model: modelToUse, tools: [], toolChoice: 'none', temperature, signal, provider });
  const content = final?.choices?.[0]?.message?.content || '';
  return { content, messages, steps: maxSteps + 1, toolResults: messages.filter((m) => m.role === 'tool'), budgetReached: true };
}
