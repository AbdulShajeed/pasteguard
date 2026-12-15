import type { FindingKind, Severity } from "./types";
import type { RiskLevel } from "./score";

export const KIND_LABELS: Record<FindingKind, string> = {
  invisible: "Invisible characters",
  bidi: "Text direction",
  homoglyph: "Look-alike letters",
  "html-comment": "Hidden comment",
  "hidden-text": "Hidden text",
  "injection-phrase": "Instruction for an AI",
  "encoded-text": "Encoded instruction",
  "reversed-text": "Backwards instruction",
  "link-text": "Instruction in a link",
};

export const SEVERITY_LABELS: Record<Severity, string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
};

export const LEVEL_LABELS: Record<RiskLevel, string> = {
  clean: "Nothing found",
  low: "Low risk",
  medium: "Medium risk",
  high: "High risk",
};
