import { describe, expect, it } from "vitest";
import { safeHttpsUrl, safeSnapchatHandle } from "@/lib/security/urls";

describe("public links", () => {
  it("keeps https links and drops script links", () => {
    expect(safeHttpsUrl("https://www.instagram.com/ellzLuxe_fragranz.gh/")).toContain("instagram.com");
    expect(safeHttpsUrl("javascript:alert(1)")).toBe("");
    expect(safeHttpsUrl("https://user:pass@instagram.com/ellz")).toBe("");
  });

  it("keeps a snapchat name and drops a path", () => {
    expect(safeSnapchatHandle("ama_candy90")).toBe("ama_candy90");
    expect(safeSnapchatHandle("ama/../../admin")).toBe("");
  });
});
