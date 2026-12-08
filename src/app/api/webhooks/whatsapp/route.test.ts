import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  updateTag: vi.fn(),
  unstable_cache: (fn: unknown) => fn,
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined, set: () => undefined, getAll: () => [] }),
  headers: async () => new Headers(),
}));

vi.mock("@/lib/env", () => ({
  env: {
    siteUrl: "https://ellzluxefragranz.com",
    whatsappVerifyToken: "verify-token",
    whatsappAppSecret: "app-secret",
    whatsappToken: "wa-token",
    whatsappPhoneNumberId: "phone-id",
  },
  isSupabaseConfigured: () => false,
  isSupabaseAdminConfigured: () => false,
}));

const fetchMock = vi.fn();

const { GET, POST } = await import("@/app/api/webhooks/whatsapp/route");

describe("WhatsApp webhook", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
  });

  it("returns the challenge only when the verify token is correct", async () => {
    const ok = await GET(
      new Request(
        "https://ellzluxefragranz.com/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=verify-token&hub.challenge=987654",
      ),
    );
    const wrong = await GET(
      new Request(
        "https://ellzluxefragranz.com/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=nope&hub.challenge=987654",
      ),
    );
    expect(ok.status).toBe(200);
    expect(await ok.text()).toBe("987654");
    expect(wrong.status).toBe(403);
    expect(await wrong.text()).not.toBe("987654");
  });

  it("rejects an invalid signature and sends no reply", async () => {
    const body = JSON.stringify({
      entry: [
        {
          changes: [
            {
              value: {
                metadata: { phone_number_id: "phone-id" },
                messages: [{ id: "m1", from: "233593634512", type: "text", text: { body: "Hello" } }],
              },
            },
          ],
        },
      ],
    });
    const response = await POST(
      new Request("https://ellzluxefragranz.com/api/webhooks/whatsapp", {
        method: "POST",
        body,
        headers: { "x-hub-signature-256": "sha256=deadbeef" },
      }),
    );
    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
