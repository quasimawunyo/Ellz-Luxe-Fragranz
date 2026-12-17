import { createServiceClient } from "@/lib/supabase/admin";

const buckets = new Map<string, { count: number; resetAt: number }>();

export function clientIp(header: string | null, realIp?: string | null) {
  const real = realIp?.split(",")[0]?.trim();
  if (real) return real.slice(0, 80);
  const first = header?.split(",")[0]?.trim();
  return (first || "anon").slice(0, 80);
}

/** Vercel sets x-real-ip. A visitor can put a fake address at the front of x-forwarded-for, so that header is only the fallback. */
export function visitorIp(hdrs: { get(name: string): string | null }) {
  return clientIp(hdrs.get("x-forwarded-for"), hdrs.get("x-real-ip"));
}

function memoryRateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1 };
  }
  if (current.count >= limit) {
    return { ok: false, remaining: 0 };
  }
  current.count += 1;
  return { ok: true, remaining: limit - current.count };
}

export async function rateLimit(key: string, limit: number, windowMs: number) {
  const admin = createServiceClient();
  if (admin) {
    const { data, error } = await admin.rpc("rate_limit_hit", {
      p_key: key,
      p_limit: limit,
      p_window_seconds: Math.max(1, Math.ceil(windowMs / 1000)),
    });
    if (!error && typeof data === "boolean") {
      return { ok: data, remaining: data ? Math.max(0, limit - 1) : 0 };
    }
  }
  return memoryRateLimit(key, limit, windowMs);
}
