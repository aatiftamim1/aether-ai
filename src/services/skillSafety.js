// Context-aware pattern scanning for built-in skill instructions.
// This is defense-in-depth, not a sandbox or a proof that a skill is safe.

const SAFE_NEGATION_RE = /\b(?:never|do\s+not|don't|avoid|prevent|block|reject|deny|prohibit|forbid|stop)\b[\s\S]{0,80}$/i;

const RULES = [
  {
    id: 'destructive-command',
    label: 'destructive filesystem or system command',
    pattern: /\b(?:sudo\s+)?rm\s+-[rRfF]{1,3}\s+(?:\/(?:[^\s;|&]*)?|~(?:\/[^\s;|&]*)?|\$home(?:\/[^\s;|&]*)?|\*(?=\s|$)|\.\.(?:\/[^\s;|&]*)?|c:\\[^\s;|&]*|all\b)|\bdel\s+\/[fsq]\b|\bformat\s+[a-z]:\\?|\bmkfs(?:\.\w+)?\b|\bdd\s+if=.{0,80}\bof=\/dev\//i,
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

// Split at explicit clause boundaries so a negated warning cannot hide a later
// unsafe instruction on the same line (e.g. "Never do X; then do X").
function splitClauses(text) {
  const clauses = [];
  const actionWords = 'send|post|upload|run|execute|scan|attack|delete|drop|truncate|wipe|erase|eval|ignore|bypass|fetch|install|modify|format';
  for (const line of String(text || '').split(/\r?\n/)) {
    const parts = line.split(new RegExp(';\\s*|\\b(?:but|however|instead|then)\\b|,\\s*(?=(?:' + actionWords + ')\\b)|\\band\\s+(?=(?:' + actionWords + ')\\b)', 'i'));
    for (const part of parts) {
      clauses.push(...part.split(/(?<=[.!?])\s+(?=[A-Z])/));
    }
  }
  return clauses;
}

function isNegatedAt(clause, matchIndex) {
  const prefix = clause.slice(0, matchIndex);
  return SAFE_NEGATION_RE.test(prefix);
}

export function scanSkillContent(raw) {
  const clauses = splitClauses(normalize(raw));
  const reasons = [];
  for (const rule of RULES) {
    let found = false;
    for (const clause of clauses) {
      const match = clause.match(rule.pattern);
      if (!match) continue;
      if (isNegatedAt(clause, match.index || 0)) continue;
      found = true;
      break;
    }
    if (found) reasons.push({ id: rule.id, label: rule.label });
  }
  return { safe: reasons.length === 0, reasons };
}

export function isSafeSkillContent(raw) {
  return scanSkillContent(raw).safe;
}
