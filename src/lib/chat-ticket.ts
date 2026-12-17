import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const TTL_SECONDS = 2 * 60 * 60;

/** A server secret already used by the shop. The pass is signed with it and the secret is never sent to the browser. */
export function chatTicketSecret() {
  return process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.MOOLRE_CALLBACK_SECRET || process.env.WHATSAPP_APP_SECRET || "";
}

function sign(secret: string, exp: number, nonce: string, ip: string) {
  return createHmac("sha256", secret).update(`${exp}.${nonce}.${ip}`).digest("hex");
}

/** A pass for the assistant, tied to this visitor and this page load. */
export function signChatTicket(secret: string, ip: string, now = Date.now()) {
  if (!secret || !ip) return "";
  const exp = Math.floor(now / 1000) + TTL_SECONDS;
  const nonce = randomBytes(16).toString("hex");
  return `${exp}.${nonce}.${sign(secret, exp, nonce, ip)}`;
}

/** The nonce when the pass is intact, unexpired, and was issued for this visitor. */
export function readChatTicket(token: string, secret: string, ip: string, now = Date.now()) {
  if (!secret || !ip || !token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [expText, nonce, sig] = parts;
  if (!/^\d+$/.test(expText) || !/^[a-f0-9]{32}$/.test(nonce) || !/^[a-f0-9]{64}$/.test(sig)) return null;
  const exp = Number(expText);
  const nowSec = Math.floor(now / 1000);
  if (exp <= nowSec || exp > nowSec + TTL_SECONDS + 60) return null;
  const expected = sign(secret, exp, nonce, ip);
  const left = Buffer.from(sig);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  return nonce;
}
