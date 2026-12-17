import { beforeEach, describe, expect, it, vi } from "vitest";
import { createServiceClient } from "@/lib/supabase/admin";
import { rateLimit, visitorIp } from "@/lib/rate-limit";

vi.mock("@/lib/supabase/admin", () => ({
  createServiceClient: vi.fn(() => null),
}));

describe("rateLimit", () => {
  beforeEach(() => {
    vi.mocked(createServiceClient).mockReset();
    vi.mocked(createServiceClient).mockReturnValue(null);
    vi.useRealTimers();
  });

  it("allows calls up to the limit, then blocks, without affecting another key", async () => {
    const windowMs = 60_000;
    await expect(rateLimit("checkout:one", 2, windowMs)).resolves.toMatchObject({ ok: true });
    await expect(rateLimit("checkout:one", 2, windowMs)).resolves.toMatchObject({ ok: true });
    await expect(rateLimit("checkout:one", 2, windowMs)).resolves.toMatchObject({ ok: false });
    await expect(rateLimit("checkout:other", 2, windowMs)).resolves.toMatchObject({ ok: true });
  });

  it("falls back to in-memory limiting when the rate limit call errors", async () => {
    vi.mocked(createServiceClient).mockReturnValue({
      rpc: async () => ({ data: null, error: { message: "db down" } }),
    } as never);
    await expect(rateLimit("checkout:rpc", 1, 60_000)).resolves.toMatchObject({ ok: true });
    await expect(rateLimit("checkout:rpc", 1, 60_000)).resolves.toMatchObject({ ok: false });
  });

  it("uses the platform address instead of a forged forwarded address", () => {
    const headers = { get: (name: string) => (name === "x-forwarded-for" ? "1.2.3.4" : name === "x-real-ip" ? "5.6.7.8" : null) };
    expect(visitorIp(headers)).toBe("5.6.7.8");
  });

  it("allows the key again after the window expires", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));
    await expect(rateLimit("checkout:window", 1, 1_000)).resolves.toMatchObject({ ok: true });
    await expect(rateLimit("checkout:window", 1, 1_000)).resolves.toMatchObject({ ok: false });
    vi.setSystemTime(new Date("2026-01-01T00:00:01.001Z"));
    await expect(rateLimit("checkout:window", 1, 1_000)).resolves.toMatchObject({ ok: true });
  });
});
