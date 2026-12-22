const CSP_TAIL = [
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data: https://*.supabase.co https://images.ellzluxefragranz.com https://pub-dd93ddd68bcb4bd799ec28fdf7a2f9ed.r2.dev",
  "font-src 'self' data:",
  "media-src 'self' blob:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.moolre.com https://vitals.vercel-insights.com https://vercel.live",
  "frame-src 'self' https://*.moolre.com https://vercel.live",
  "frame-ancestors 'self'",
  "form-action 'self' https://api.moolre.com https://*.moolre.com",
  "base-uri 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
];

function csp(scriptSrc: string) {
  return ["default-src 'self'", scriptSrc, ...CSP_TAIL].join("; ").replace(/\s+/g, " ").trim();
}

export function contentSecurityPolicy(nonce: string) {
  const isDev = process.env.NODE_ENV === "development";
  return csp(`script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""} https://vercel.live`);
}

/** Cacheable pages cannot carry a per-request nonce, so inline scripts are allowed by hash. */
export function publicContentSecurityPolicy(hashes: string[] = []) {
  const isDev = process.env.NODE_ENV === "development";
  if (isDev) {
    return csp(`script-src 'self' 'unsafe-inline' 'unsafe-eval' https://vercel.live`);
  }
  const hashed = hashes.length ? ` ${hashes.join(" ")}` : "";
  return csp(`script-src 'self'${hashed} https://vercel.live`);
}

export function isPrivatePath(pathname: string) {
  return (
    pathname.startsWith("/cart") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/account") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/signup") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/track") ||
    pathname.startsWith("/auth")
  );
}
