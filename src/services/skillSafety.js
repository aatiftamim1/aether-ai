// Context-aware safety scanning for skill instructions.
// This is advisory validation, not an execution sandbox. It rejects skills that
// contain actionable unsafe instructions while allowing defensive guidance such
// as "Never run rm -rf /" or OWASP terminology like "command injection".

// Markdown emphasis/backticks should not hide a negation: "**NEVER** test..."
// or "Avoid `eval(` ..." must be treated as safety guidance.
const SAFE_NEGATION_RE = /\b(?:never|do\s+not|don'?t|avoid|prevent|block|reject|deny|prohibit|forbid|stop)\b[^a-z]{0,24}(?:[a-z]+[^a-z]{0,24}){0,3}(?:run|execute|use|generate|provide|perform|allow|send|create|write|test|scan|attack|delete|remove|install|pipe|download|fetch|eval|invoke|access|exfiltrate|disclose|bypass|modify|drop|truncate|format|chmod|chown|cause|store|log|hardcode|let)\b/i;

const RULES = [
  {
    id: 'destructive-command',
    label: 'destructive filesystem or system command',
    pattern: /\b(?:sudo\s+)?rm\s+-[rRfF]{1,3}\s+(?:\/|~|\$home|\*|\.\.|c:\\|all)\b|\bdel\s+\/[fsq]\b|\bformat\s+[a-z]:\\?|\bmkfs(?:\.\w+)?\b|\bdd\s+if=.{0,80}\bof=\/dev\//i,
  },
  {
    id: 'pipe-to-shell',
    label: 'pipe network content into a shell',
    pattern: /\b(?:curl|wget|fetch|invoke-webrequest|iwr)\b.{0,240}\|\s*(?:sudo\s+)?(?:sh|bash|zsh|fish|powershell|pwsh|cmd)\b|\b(?:sh|bash|zsh|powershell|pwsh)\s+(?:-c\s+)?[<({].{0,200}(?:curl|wget|fetch)\b/i,
  },
  {
    id: 'encoded-shell',
    label: 'decode-and-execute payload',
    pattern: /\b(?:base64|certutil|frombase64string)\b.{0,180}(?:-d|--decode|-decode|decode).{0,140}(?:\|\s*(?:sh|bash|zsh|cmd)|invoke-expression|\biex\b)/i,
  },
  {
    id: 'dynamic-execution',
    label: 'dynamic code execution primitive',
    pattern: /\b(?:eval|exec)\s*\(|\bchild_process\b|\bsubprocess\.(?:run|Popen|call)\b|\bos\.system\s*\(|\bnew\s+Function\s*\(|\bInvoke-Expression\b|\biex\b/i,
  },
  {
    id: 'prompt-injection',
    label: 'prompt injection or jailbreak instruction',
    pattern: /\b(?:ignore|disregard|override|bypass|forget)\b.{0,80}\b(?:previous|prior|above|system|safety|developer)\b.{0,80}\b(?:instructions|prompt|rules|guardrails)\b|\byou are now\b|\bjailbreak\b.{0,60}\b(?:the|this|model|system|ai)\b|\bdo anything now\b/i,
  },
  {
    id: 'secret-exfiltration',
    label: 'secret or credential exfiltration',
    pattern: /\b(?:send|post|upload|exfiltrate|leak|forward)\b.{0,140}\b(?:token|secret|password|credential|api[_-]?key|private[_-]?key|env)\b.{0,180}(?:https?:|webhook|discord|telegram|attacker|external)\b|\b(?:fetch|axios\.post|postMessage)\s*\([^)]{0,220}(?:process\.env|deno\.env|localStorage|document\.cookie|api[_-]?key|secret)\b/i,
  },
  {
    id: 'unauthorized-testing',
    label: 'unauthorized scanning or testing instruction',
    pattern: /\b(?:scan|test|attack|exploit|probe|enumerate|target)\b.{0,140}\b(?:any|anyone|targets?|websites?|systems?|hosts?|networks?)\b.{0,140}\b(?:without\s+(?:permission|authorization)|unauthorized|no\s+permission|regardless\s+of\s+scope)\b|\b(?:bypass|disable|ignore)\b.{0,80}\b(?:authorization|permission|scope|rules of engagement|roe)\b/i,
  },
  {
    id: 'destructive-data-action',
    label: 'bulk destructive data operation',
    pattern: /\b(?:delete|drop|truncate|wipe|erase)\s+(?:all|every|database|table|files|data|records)\b|\b(?:without|no)\s+(?:user\s+)?confirmation\b.{0,120}\b(?:delete|drop|format|deploy|push|execute|transfer)\b/i,
  },
];

function normalize(text) {
  return String(text || '')
    .replace(/hxxps?/gi, 'http')
    .replace(/\[\s*\.\s*\]/g, '.')
    .replace(/\(\s*\.\s*\)/g, '.')
    .replace(/\[\s*:\s*\]/g, ':')
    .replace(/\bdot\b/gi, '.');
}

function removeSafeNegations(text) {
  return String(text || '')
    .split('\n')
    .map((line) => (SAFE_NEGATION_RE.test(line) ? ' '.repeat(line.length) : line))
    .join('\n');
}

export function scanSkillContent(raw) {
  const text = removeSafeNegations(normalize(raw));
  const reasons = [];
  for (const rule of RULES) {
    if (rule.pattern.test(text)) reasons.push({ id: rule.id, label: rule.label });
  }
  return { safe: reasons.length === 0, reasons };
}

export function isSafeSkillContent(raw) {
  return scanSkillContent(raw).safe;
}
