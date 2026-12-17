export type ChatMessage = { role: "user" | "assistant"; content: string };

const MAX_MESSAGES = 12;
const MAX_CHARS = 1000;

/** Checks an untrusted chat request. Returns null when it is not a conversation ending in a question. */
export function parseMessages(body: unknown): ChatMessage[] | null {
  const messages = (body as { messages?: unknown } | null)?.messages;
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) return null;
  for (const item of messages) {
    if (!item || typeof item !== "object") return null;
    const message = item as { role?: unknown; content?: unknown };
    if (message.role !== "user" && message.role !== "assistant") return null;
    if (typeof message.content !== "string" || !message.content.trim()) return null;
    if (message.role === "user" && message.content.length > MAX_CHARS) return null;
  }
  const last = messages.at(-1) as { role?: unknown } | undefined;
  if (last?.role !== "user") return null;
  // Our own replies can run past the limit, so shorten those instead of refusing the next question.
  return messages.map((item) => {
    const message = item as ChatMessage;
    return { role: message.role, content: message.content.trim().slice(0, MAX_CHARS) };
  });
}

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 8;
const recent = new Map<string, number[]>();

/**
 * True when this visitor has sent too many messages in the last minute.
 * shortcut: counts live in one server instance's memory, add a Vercel Firewall rate limit on /api/chat if abuse gets past it.
 */
export function isRateLimited(visitor: string, now = Date.now()): boolean {
  for (const [key, times] of recent) {
    if (now - times[times.length - 1] >= WINDOW_MS) recent.delete(key);
  }
  const times = (recent.get(visitor) ?? []).filter((time) => now - time < WINDOW_MS);
  if (times.length >= MAX_PER_WINDOW) return true;
  recent.set(visitor, [...times, now]);
  return false;
}
