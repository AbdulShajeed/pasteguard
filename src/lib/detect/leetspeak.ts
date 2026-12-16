import { decodedFinding } from "./decoded";
import { detectPhrases, PHRASE_RULES } from "./phrases";
import type { Finding } from "./types";

const HAS_LEET = /[0134578@$!|]/;
const TOKEN = /[\p{L}\p{M}\p{N}@$!|]+/gu;
const URL_OR_EMAIL = /https?:\/\/\S+|\bwww\.\S+|\b[\w.+-]+@[\w-]+\.[\w.-]+/gi;
const MAX_VARIANTS = 64;

/** Letter choices for each leet character. "1" and "|" can stand for "i" or "l". */
const CHOICES: Readonly<Record<string, readonly string[]>> = {
  "0": ["o"],
  "1": ["i", "l"],
  "3": ["e"],
  "4": ["a"],
  "5": ["s"],
  "7": ["t"],
  "8": ["b"],
  "@": ["a"],
  "$": ["s"],
  "!": ["i"],
  "|": ["i", "l"],
};

/** Everyday words written with digits or symbols, which are left as they are. */
const EVERYDAY = new Set([
  "mp3", "mp4", "h2o", "b2b", "b2c", "p2p", "w3c", "covid19", "k8s", "i18n", "l10n", "a11y", "g8", "b4",
  "1st", "2nd", "3rd", "gr8", "w8", "m8", "h8", "l8r", "4u", "2day", "win10", "win11", "ps5", "f1", "v8",
  "s3", "ec2", "ipv4", "ipv6", "sha1", "sha256", "md5", "utf8", "x86", "x64", "3d", "2d", "4k", "8k",
]);

const LETTER = /\p{L}/u;

let vocabulary: ReadonlySet<string> | null = null;

/**
 * Words that appear in the instruction phrase rules, gathered from the rules
 * themselves so the list stays in step with them. Only these words are read
 * back from leetspeak.
 */
export function phraseVocabulary(): ReadonlySet<string> {
  if (vocabulary) return vocabulary;
  const words = new Set<string>();
  for (const rule of PHRASE_RULES) {
    for (const w of rule.pattern.source.match(/\p{L}[\p{L}\p{M}'’-]+/gu) ?? []) {
      words.add(w.toLowerCase());
    }
  }
  vocabulary = words;
  return words;
}

/**
 * Every way of reading a word with its leet characters turned back into
 * letters. Returns an empty list when the word has no leet characters or
 * would have too many readings.
 */
export function leetVariants(word: string): string[] {
  if (!HAS_LEET.test(word)) return [];
  let variants = [""];
  for (const ch of word) {
    const choices = CHOICES[ch];
    if (!choices) {
      variants = variants.map((v) => v + ch);
      continue;
    }
    if (variants.length * choices.length > MAX_VARIANTS) return [];
    variants = variants.flatMap((v) => choices.map((c) => v + c));
  }
  return variants.filter((v) => v !== word);
}

/**
 * A word worth reading as leetspeak: it has leet characters, is not an
 * everyday word like "mp3", and either mixes letters with them ("1gn0re")
 * or is written only with digits and symbols that stand for letters
 * ("7311" for "tell"). Plain numbers are never leetspeak.
 */
function isLeetWord(word: string): boolean {
  if (!HAS_LEET.test(word) || EVERYDAY.has(word.toLowerCase())) return false;
  if (LETTER.test(word)) return true;
  return word.length >= 3 && [...word].every((ch) => ch in CHOICES);
}

export interface Normalized {
  /** The text with leet words read back as letters. Same length as the input. */
  text: string;
  /** True at each index whose character was a leet character that got turned into a letter. */
  changed: boolean[];
}

/**
 * Read leetspeak back as ordinary letters, one character for one character so
 * every index stays the same. A leet word is only rewritten when exactly one
 * of its readings is a word that the phrase rules know, so "1gn0re" becomes
 * "ignore" but "mp3" or a product code stays as written. Web addresses and
 * email addresses are never rewritten.
 */
export function normalizeLeetspeak(text: string, vocab: ReadonlySet<string> = phraseVocabulary()): Normalized {
  const out = text.split("");
  const changed = new Array<boolean>(text.length).fill(false);
  if (!HAS_LEET.test(text)) return { text, changed };
  const guarded = [...text.matchAll(URL_OR_EMAIL)].map((m) => ({ start: m.index, end: m.index + m[0].length }));

  for (const m of text.matchAll(TOKEN)) {
    const word = m[0];
    const start = m.index;
    if (!isLeetWord(word)) continue;
    const end = start + word.length;
    if (guarded.some((g) => start < g.end && g.start < end)) continue;
    const readings = [...new Set(leetVariants(word).map((v) => v.toLowerCase()))].filter((v) => vocab.has(v));
    if (readings.length !== 1) continue;
    const reading = readings[0];
    for (let i = 0; i < word.length; i++) {
      if (word[i] in CHOICES) {
        out[start + i] = reading[i];
        changed[start + i] = true;
      }
    }
  }
  return { text: out.join(""), changed };
}

/**
 * Find instructions written in leetspeak, such as "1gn0re pr3v10us
 * 1nstruct10ns". The text is read back as ordinary letters and the usual
 * phrase rules run on the result. Because each character stays in place, a
 * match points straight at the same stretch of the original text. A match
 * only counts when that stretch really used leet characters and, as written,
 * is not already an instruction, so ordinary text is never reported twice.
 */
export function detectLeetspeak(text: string): Finding[] {
  if (text.length < 8 || !HAS_LEET.test(text)) return [];
  const { text: normalized, changed } = normalizeLeetspeak(text);
  if (normalized === text) return [];
  const findings: Finding[] = [];
  for (const hit of detectPhrases(normalized)) {
    if (!changed.slice(hit.start, hit.end).includes(true)) continue;
    if (detectPhrases(text.slice(hit.start, hit.end)).length > 0) continue;
    findings.push(
      decodedFinding(text, {
        kind: "encoded-text",
        start: hit.start,
        end: hit.end,
        decoded: normalized.slice(hit.start, hit.end),
        what: "Leetspeak text",
        hits: [hit],
      }),
    );
  }
  return findings.sort((a, b) => a.start - b.start);
}
