import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { env, isSupabaseConfigured } from "@/lib/env";
import { contentSecurityPolicy, isPrivatePath, publicContentSecurityPolicy } from "@/lib/security/csp";
import { inlineScriptHashes } from "@/lib/security/inline-hashes";
import { canonicalRedirect } from "@/lib/site-url";

const CSP_PASS_HEADER = "x-ellz-csp-pass";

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

function isHtmlPageRequest(request: NextRequest) {
  if (request.headers.get("rsc") === "1") return false;
  const accept = request.headers.get("accept") ?? "";
  if (accept.includes("text/x-component")) return false;
  const last = request.nextUrl.pathname.split("/").pop() ?? "";
  if (last.includes(".") && !last.endsWith(".html")) return false;
  return accept.includes("text/html") || accept.includes("*/*") || accept === "";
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

function stripHtmlCors(response: NextResponse) {
  response.headers.delete("access-control-allow-origin");
  response.headers.delete("Access-Control-Allow-Origin");
}

function newNonce() {
  return Buffer.from(crypto.randomUUID()).toString("base64");
}

function isCspPass(request: NextRequest) {
  return request.headers.get(CSP_PASS_HEADER) === "1";
}

async function hashedHtmlResponse(request: NextRequest) {
  const headers = new Headers();
  headers.set("accept", "text/html");
  headers.set(CSP_PASS_HEADER, "1");
  const cookie = request.headers.get("cookie");
  if (cookie) headers.set("cookie", cookie);
  const page = await fetch(request.url, { headers, redirect: "manual" });
  const html = await page.text();
  const response = new NextResponse(html, { status: page.status, headers: page.headers });
  response.headers.delete("content-encoding");
  response.headers.delete("content-length");
  response.headers.delete("transfer-encoding");
  response.headers.set("Content-Security-Policy", publicContentSecurityPolicy(inlineScriptHashes(html)));
  applyCache(response, request.nextUrl.pathname);
  stripHtmlCors(response);
  return response;
}

async function policyFor(request: NextRequest) {
  if (isPrivatePath(request.nextUrl.pathname)) return contentSecurityPolicy(newNonce());
  return publicContentSecurityPolicy();
}

async function withCsp(request: NextRequest) {
  if (!isCspPass(request) && isHtmlPageRequest(request) && process.env.NODE_ENV !== "development") {
    try {
      return await hashedHtmlResponse(request);
    } catch {
      // Fall through to the normal page response if the hash pass cannot run.
    }
  }

  const requestHeaders = new Headers(request.headers);
  const csp = await policyFor(request);
  requestHeaders.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  if (isCspPass(request)) {
    response.headers.set("Cache-Control", "private, no-store");
  } else {
    applyCache(response, request.nextUrl.pathname);
  }
  stripHtmlCors(response);
  return response;
}

export async function proxy(request: NextRequest) {
  const redirectTo = canonicalRedirect(
    request.headers.get("host"),
    `${request.nextUrl.pathname}${request.nextUrl.search}`,
  );
  if (redirectTo) return NextResponse.redirect(redirectTo, 308);

  let response = await withCsp(request);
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
      async setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = await withCsp(request);
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        applyCache(response, pathname);
        stripHtmlCors(response);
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
