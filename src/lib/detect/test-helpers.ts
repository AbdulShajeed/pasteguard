/** Build a string of Unicode tag characters that mirrors the given ASCII text. Used to make test and sample inputs. */
export function toTagChars(ascii: string): string {
  return Array.from(ascii)
    .map((ch) => String.fromCodePoint(0xe0000 + ch.charCodeAt(0)))
    .join("");
}
