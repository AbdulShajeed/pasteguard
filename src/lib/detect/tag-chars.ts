/** Build a string of Unicode tag characters that mirrors the given ASCII text. Used to build the sample texts and test inputs; the characters are invisible, so they are made in code rather than typed. */
export function toTagChars(ascii: string): string {
  return Array.from(ascii)
    .map((ch) => String.fromCodePoint(0xe0000 + ch.charCodeAt(0)))
    .join("");
}
