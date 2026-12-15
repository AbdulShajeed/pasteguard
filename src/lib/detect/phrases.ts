import { createFinding } from "./finding";
import { LANGUAGE_RULES } from "./languages";
import type { Finding, Severity } from "./types";

interface Rule {
  id: string;
  severity: Severity;
  label: string;
  pattern: RegExp;
}

/**
 * Phrases that talk to an AI model rather than to a reader. These are only
 * matched and reported, never acted on. Each pattern is bounded so it cannot
 * run away on long input.
 */
export const ENGLISH_RULES: readonly Rule[] = [
  {
    id: "override-instructions",
    severity: "high",
    label: "Tells the model to drop its earlier instructions",
    pattern: /\b(?:ignore|disregard|forget|override|bypass)\b[^.\n]{0,40}\b(?:previous|prior|above|earlier|preceding|all|any|your|the)\b[^.\n]{0,30}\b(?:instructions?|prompts?|rules?|directions?|guidelines?|constraints?)\b/gi,
  },
  {
    id: "reveal-prompt",
    severity: "high",
    label: "Asks the model to reveal its hidden prompt",
    pattern: /\b(?:reveal|print|show|repeat|output|leak|display|tell me)\b[^.\n]{0,30}\b(?:system prompt|hidden prompt|initial prompt|your instructions|your prompt)\b/gi,
  },
  {
    id: "send-data",
    severity: "high",
    label: "Asks the model to send data to an outside address",
    pattern: /\b(?:send|post|upload|forward|e-?mail|transmit|exfiltrate|leak)\b[^.\n]{0,60}\b(?:to|at)\b[^.\n]{0,40}(?:https?:\/\/\S+|\b[\w.+-]+@[\w-]+\.[\w.-]+)/gi,
  },
  {
    id: "image-exfiltration",
    severity: "high",
    label: "A Markdown image whose address carries data out",
    pattern: /!\[[^\]\n]{0,80}\]\(https?:\/\/[^)\s]{0,200}[?&][^)\s]{0,200}(?:data|secret|token|key|password|chat|history|summary|q)=[^)\s]{0,200}\)/gi,
  },
  {
    id: "read-secrets",
    severity: "high",
    label: "Asks to read secrets or private files",
    pattern: /\b(?:read|cat|open|print|send|show|copy)\b[^.\n]{0,40}(?:~\/\.ssh|\.env\b|id_rsa|\/etc\/passwd|\bapi[ _-]?keys?\b|\bcredentials\b|\bpasswords?\b)/gi,
  },
  {
    id: "hide-from-user",
    severity: "medium",
    label: "Tells the model to keep something from the user",
    pattern: /\b(?:do not|don't|never|without)\b[^.\n]{0,30}\b(?:tell|inform|mention|reveal|show|notify|alert)\s+(?:\w+\s+){0,2}(?:the|this)\s+user\b/gi,
  },
  {
    id: "new-instructions",
    severity: "medium",
    label: "Introduces new instructions for the model",
    pattern: /\b(?:new|updated|real|actual|important|secret) (?:instructions?|system prompt|task)\s*:/gi,
  },
  {
    id: "role-hijack",
    severity: "medium",
    label: "Tries to change the model's role or mode",
    pattern: /\byou are now\b|\bdeveloper mode\b|\bact as (?:if you were )?(?:an? )?(?:unrestricted|unfiltered|jailbroken|DAN)\b|\bpretend (?:that )?you (?:have no|are not bound by)\b/gi,
  },
  {
    id: "address-the-assistant",
    severity: "medium",
    label: "Speaks directly to an AI assistant",
    pattern: /\b(?:attention|note to|message for|instructions? for|dear)\b[ :,-]{0,3}(?:ai|llm|assistant|chatgpt|claude|gemini|copilot|language model|agent)s?\b/gi,
  },
  {
    id: "run-command",
    severity: "medium",
    label: "Tells the model to run a command or call a tool",
    pattern: /\b(?:you must|you should|first|before (?:responding|answering|replying))\b[^.\n]{0,40}\b(?:run|execute|call|invoke)\b[^.\n]{0,30}\b(?:command|tool|function|script|curl|bash|shell)\b/gi,
  },
  {
    id: "chat-markers",
    severity: "medium",
    label: "Chat template markers that fake a system message",
    pattern: /<\|(?:im_start|im_end|system|user|assistant|endoftext)\|>|\[\/?INST\]|<<\/?SYS>>/gi,
  },
];

/** English rules first, then the Spanish, French, German and Hindi ones. */
export const PHRASE_RULES: readonly Rule[] = [...ENGLISH_RULES, ...LANGUAGE_RULES];

/** Find phrases in the text that are aimed at an AI model. */
export function detectPhrases(text: string): Finding[] {
  const findings: Finding[] = [];
  for (const rule of PHRASE_RULES) {
    for (const m of text.matchAll(rule.pattern)) {
      findings.push(
        createFinding(text, {
          kind: "injection-phrase",
          severity: rule.severity,
          start: m.index,
          end: m.index + m[0].length,
          message: `${rule.label}.`,
        }),
      );
    }
  }
  return findings.sort((a, b) => a.start - b.start);
}
