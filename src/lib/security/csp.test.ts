import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, isPrivatePath, publicContentSecurityPolicy } from "@/lib/security/csp";
import { sha256Csp } from "@/lib/security/inline-hashes";

describe("content security policy", () => {
  it("does not allow un-nonced inline scripts", () => {
    const policy = contentSecurityPolicy("test-nonce");
    const scriptSrc = policy.split("; ").find((part) => part.startsWith("script-src")) ?? "";
    expect(scriptSrc).toContain("'nonce-test-nonce'");
    expect(scriptSrc).toContain("'strict-dynamic'");
    expect(scriptSrc).not.toMatch(/script-src[^;]*'unsafe-inline'/);
  });

  it("lets cacheable pages load this site's scripts by hash", () => {
    const hash = sha256Csp("self.__next_f=self.__next_f||[]");
    const scriptSrc = publicContentSecurityPolicy([hash]).split("; ").find((part) => part.startsWith("script-src")) ?? "";
    expect(scriptSrc).toContain("'self'");
    expect(scriptSrc).toContain(hash);
    expect(scriptSrc).toContain("https://vercel.live");
    expect(scriptSrc).not.toMatch(/'unsafe-inline'/);
    expect(isPrivatePath("/checkout")).toBe(true);
    expect(isPrivatePath("/shop")).toBe(false);
  });

  it("allows bottle photos from the image host", () => {
    expect(contentSecurityPolicy("test-nonce")).toContain("https://images.ellzluxefragranz.com");
    expect(publicContentSecurityPolicy()).toContain("https://images.ellzluxefragranz.com");
  });
});
