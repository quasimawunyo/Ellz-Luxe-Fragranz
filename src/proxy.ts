import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { env, isSupabaseConfigured } from "@/lib/env";
import { isPrivatePath, publicContentSecurityPolicy } from "@/lib/security/csp";
import { canonicalRedirect } from "@/lib/site-url";

function sessionNeedsRefresh(request: NextRequest) {
  const chunks = request.cookies
    .getAll()
    .filter((cookie) => cookie.name.includes("-auth-token"))
    .sort((a, b) => a.name.localeCompare(b.name));
  if (!chunks.length) return false;
  try {
    const raw = chunks.map((cookie) => cookie.value).join("");
    const json = raw.startsWith("base64-")
      ? Buffer.from(raw.slice("base64-".length), "base64url").toString("utf8")
      : raw;
    const session = JSON.parse(json) as { expires_at?: number };
    if (typeof session.expires_at !== "number") return true;
    return session.expires_at * 1000 < Date.now() + 60_000;
  } catch {
    return true;
  }
}

function isCatalogPath(pathname: string) {
  return (
    pathname === "/shop" ||
    pathname.startsWith("/shop/") ||
    pathname.startsWith("/product/") ||
    pathname === "/collections" ||
    pathname.startsWith("/collections/") ||
    pathname === "/brands" ||
    pathname.startsWith("/brands/") ||
    pathname.startsWith("/legal/")
  );
}

function applyCache(response: NextResponse, pathname: string) {
  if (isPrivatePath(pathname) || response.cookies.getAll().length > 0) {
    response.headers.set("Cache-Control", "private, no-store");
    return;
  }
  if (isCatalogPath(pathname)) {
    response.headers.set("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
  }
}

function withCsp(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  const csp = publicContentSecurityPolicy();
  requestHeaders.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  applyCache(response, request.nextUrl.pathname);
  return response;
}

export async function proxy(request: NextRequest) {
  const redirectTo = canonicalRedirect(
    request.headers.get("host"),
    `${request.nextUrl.pathname}${request.nextUrl.search}`,
  );
  if (redirectTo) return NextResponse.redirect(redirectTo, 308);

  let response = withCsp(request);
  const { pathname } = request.nextUrl;
  const isProtected = pathname.startsWith("/account") || pathname.startsWith("/admin");

  if (!isSupabaseConfigured()) {
    if (isProtected) {
      const login = new URL("/login", request.url);
      login.searchParams.set("next", pathname);
      return NextResponse.redirect(login);
    }
    return response;
  }

  if (!isProtected && !sessionNeedsRefresh(request)) {
    return response;
  }

  const supabase = createServerClient(env.supabaseUrl!, env.supabaseAnonKey!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = withCsp(request);
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        applyCache(response, pathname);
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isProtected && !user) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }

  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp4)$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
