import { minorFromCedisInput } from "@/lib/money";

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

const SHOP_LINK_HOSTS = new Set(["ellzluxefragranz.com", "wa.me", "google.com"]);

function cedisAmounts(text: string) {
  const found = new Set<number>();
  for (const match of text.matchAll(/GH₵\s?([\d,]+(?:\.\d{1,2})?)/g)) {
    const minor = minorFromCedisInput(match[1]);
    if (minor != null) found.add(minor);
  }
  return found;
}

function phoneForms(value: string) {
  const digits = value.replace(/\D/g, "");
  const forms = new Set<string>();
  if (!digits) return forms;
  forms.add(digits);
  if (digits.startsWith("0")) forms.add(`233${digits.slice(1)}`);
  if (digits.startsWith("233") && digits.length > 3) forms.add(`0${digits.slice(3)}`);
  return forms;
}

/**
 * A model reply may only link to this shop, WhatsApp, or a page already in the shop notes.
 * A long number that is not the shop phone is dropped, so a tricked reply cannot hand out another account.
 */
export function safeChatReply(reply: string, allowedText: string, shopPhone: string): string | null {
  const trimmed = reply.trim();
  if (!trimmed || trimmed.length > 4000) return null;
  const knownNumbers = phoneForms(shopPhone);
  const urls = trimmed.match(/https?:\/\/[^\s)]+/gi) ?? [];
  for (const raw of urls) {
    const clean = raw.replace(/[.,]+$/, "");
    if (allowedText.includes(clean)) continue;
    try {
      const host = new URL(clean).hostname.toLowerCase().replace(/^www\./, "");
      if (!SHOP_LINK_HOSTS.has(host)) return null;
    } catch {
      return null;
    }
  }
  const knownPrices = cedisAmounts(allowedText);
  for (const price of cedisAmounts(trimmed)) {
    if (price !== 0 && !knownPrices.has(price)) return null;
  }
  const chunks = trimmed.match(/\d[\d\s-]{8,}\d/g) ?? [];
  for (const chunk of chunks) {
    const digits = chunk.replace(/\D/g, "");
    if (digits.length < 10) continue;
    if (knownNumbers.has(digits)) continue;
    return null;
  }
  const products = catalogueProducts(allowedText);
  if (products && !stockClaimsMatch(trimmed, products)) return null;
  return trimmed;
}

type StockedSize = { size: string; inStock: boolean };
type StockedProduct = { name: string; sizes: StockedSize[] };

function catalogueProducts(text: string): StockedProduct[] | null {
  try {
    const data = JSON.parse(text) as { products?: unknown };
    if (!Array.isArray(data.products)) return null;
    const products: StockedProduct[] = [];
    for (const item of data.products) {
      if (!item || typeof item !== "object") continue;
      const record = item as { name?: unknown; sizes?: unknown };
      const name = String(record.name ?? "").trim();
      if (name.length < 3) continue;
      const sizes = Array.isArray(record.sizes)
        ? record.sizes.map((size) => {
            const row = size as { size?: unknown; inStock?: unknown };
            return { size: String(row.size ?? "").trim().toLowerCase(), inStock: row.inStock === true };
          })
        : [];
      products.push({ name, sizes });
    }
    return products;
  } catch {
    return null;
  }
}

const STOCK_OUT = /\b(sold out|out of stock|unavailable|not in stock)\b/i;
const STOCK_IN = /\b(in stock|back in stock)\b/i;

/** A stock sentence has to match the catalogue. A count of bottles left is never published, so it is refused. */
function stockClaimsMatch(reply: string, products: StockedProduct[]) {
  if (/\b\d+\s+(?:bottles?\s+)?left\b/i.test(reply)) return false;
  const ordered = [...products].sort((a, b) => b.name.length - a.name.length);
  for (const sentence of reply.split(/(?<=[.!?])\s+/)) {
    const saysOut = STOCK_OUT.test(sentence);
    const saysIn = STOCK_IN.test(sentence);
    if (!saysOut && !saysIn) continue;
    if (saysOut && saysIn) return false;
    const lower = sentence.toLowerCase();
    let named = false;
    for (const product of ordered) {
      if (!lower.includes(product.name.toLowerCase())) continue;
      named = true;
      const size = product.sizes.find((item) => item.size && lower.includes(item.size));
      const inStock = size ? size.inStock : product.sizes.some((item) => item.inStock);
      if (saysIn && !inStock) return false;
      if (saysOut && inStock) return false;
    }
    if (named) continue;
    if (!/\b(everything|all of them|nothing|none of them)\b/i.test(sentence)) continue;
    const anyInStock = products.some((product) => product.sizes.some((size) => size.inStock));
    if (saysOut && anyInStock) return false;
    if (saysIn && !anyInStock) return false;
  }
  return true;
}

/** Browsers send Origin. A page on another site cannot pretend to be this shop. */
export function chatOriginAllowed(origin: string | null, host: string | null, siteUrl: string) {
  if (!origin) return false;
  let originHost = "";
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return false;
  }
  const requestHost = (host ?? "").trim().toLowerCase();
  let siteHost = "";
  try {
    siteHost = new URL(siteUrl).host.toLowerCase();
  } catch {
    siteHost = "";
  }
  return originHost === requestHost || originHost === siteHost || (siteHost !== "" && originHost === `www.${siteHost}`);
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
