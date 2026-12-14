export const ALLOWED_EXTENSIONS = [".txt", ".md", ".markdown", ".html", ".htm"] as const;
/** Larger files are refused. The checker works on text up to 200,000 characters. */
export const MAX_FILE_BYTES = 500_000;

export type FileCheck = { ok: true } | { ok: false; reason: string };

function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot).toLowerCase();
}

/** Decide whether a file can be loaded, from its name and size alone. */
export function checkFile(file: { name: string; size: number }): FileCheck {
  const ext = extensionOf(file.name);
  if (!(ALLOWED_EXTENSIONS as readonly string[]).includes(ext)) {
    return {
      ok: false,
      reason: `"${file.name}" is not a supported file. Use ${ALLOWED_EXTENSIONS.join(", ")}.`,
    };
  }
  if (file.size === 0) {
    return { ok: false, reason: `"${file.name}" is empty.` };
  }
  if (file.size > MAX_FILE_BYTES) {
    return {
      ok: false,
      reason: `"${file.name}" is too large (${Math.ceil(file.size / 1000).toLocaleString("en-US")} KB). The limit is ${(MAX_FILE_BYTES / 1000).toLocaleString("en-US")} KB.`,
    };
  }
  return { ok: true };
}
