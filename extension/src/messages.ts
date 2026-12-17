import type { CheckResult, CopyChecker } from "./copy-check";

/** Messages the popup sends to the content script in the current tab. */
export type Request = { type: "pasteguard:last" };

export interface LastResponse {
  result: CheckResult | null;
}

export function isRequest(message: unknown): message is Request {
  if (!message || typeof message !== "object") return false;
  const type = (message as { type?: unknown }).type;
  return type === "pasteguard:last";
}

/**
 * Answer a popup request from the in-memory checker. Only messages from this
 * extension are answered; anything else gets undefined.
 */
export function handleRequest(
  checker: CopyChecker,
  message: unknown,
  sender: { id?: string },
  extensionId: string,
): LastResponse | undefined {
  if (sender.id !== extensionId || !isRequest(message)) return undefined;
  return { result: checker.lastResult() };
}
