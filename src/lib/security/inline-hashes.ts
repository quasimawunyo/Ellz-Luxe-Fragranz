import { createHash } from "node:crypto";

const SCRIPT_TAG = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;

function isExecutableInline(attrs: string, body: string) {
  if (!body) return false;
  if (/\bsrc\s*=/.test(attrs)) return false;
  if (/\btype\s*=\s*(['"]?)application\/ld\+json\1/i.test(attrs)) return false;
  if (/\btype\s*=\s*(['"]?)application\/json\1/i.test(attrs)) return false;
  return true;
}

export function sha256Csp(source: string) {
  return `'sha256-${createHash("sha256").update(source, "utf8").digest("base64")}'`;
}

/** Hashes of parser-inserted JavaScript blocks, in document order, without duplicates. */
export function inlineScriptHashes(html: string) {
  const hashes: string[] = [];
  const seen = new Set<string>();
  for (const match of html.matchAll(SCRIPT_TAG)) {
    const attrs = match[1] ?? "";
    const body = match[2] ?? "";
    if (!isExecutableInline(attrs, body)) continue;
    const hash = sha256Csp(body);
    if (seen.has(hash)) continue;
    seen.add(hash);
    hashes.push(hash);
  }
  return hashes;
}
