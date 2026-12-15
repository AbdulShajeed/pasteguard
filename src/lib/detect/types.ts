export type FindingKind =
  | "invisible"
  | "bidi"
  | "homoglyph"
  | "html-comment"
  | "hidden-text"
  | "injection-phrase"
  | "encoded-text"
  | "reversed-text"
  | "link-text";

export type Severity = "low" | "medium" | "high";

/** One thing worth a second look in the checked text. PasteGuard only reports these; it never acts on them. */
export interface Finding {
  kind: FindingKind;
  severity: Severity;
  /** Start of the match as a UTF-16 index into the checked text. */
  start: number;
  /** End of the match (exclusive), as a UTF-16 index. */
  end: number;
  /** 1-based line of the start. */
  line: number;
  /** 1-based column of the start, counted in UTF-16 units from the line start. */
  column: number;
  /** A plain-language explanation. */
  message: string;
  /** The match with some text around it, with invisible characters made visible. Safe to show. */
  snippet: string;
  /** Hidden text that was decoded from the match, if any (for example from Unicode tag characters). */
  hiddenText?: string;
}
