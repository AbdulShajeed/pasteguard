import { z } from "zod";

/**
 * One saved check. Only numbers and a short label are kept. The text that was
 * checked is never saved.
 */
export const historyEntrySchema = z.object({
  id: z.string().min(1),
  /** When the result was saved, as an ISO 8601 date and time. */
  at: z.iso.datetime(),
  /** Where the text came from: "Pasted text" or a file name. */
  source: z.string().min(1).max(120),
  length: z.number().int().nonnegative(),
  score: z.number().int().min(0).max(100),
  level: z.enum(["clean", "low", "medium", "high"]),
  findingCount: z.number().int().nonnegative(),
});

export type HistoryEntry = z.infer<typeof historyEntrySchema>;
export type NewHistoryEntry = Omit<HistoryEntry, "id" | "at">;
