import { timingSafeEqual } from "node:crypto";

function secretsMatch(received: string, expected: string) {
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function verifyMoolreCallbackSecret(received: string | undefined, expected: string) {
  if (!received) return false;
  return secretsMatch(received, expected);
}
