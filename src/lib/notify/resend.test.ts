import { describe, expect, it } from "vitest";
import { configuredSender, replyAddress, resendErrorMessage } from "@/lib/notify/resend";

describe("configuredSender", () => {
  it("keeps a shop sender and refuses the Resend sandbox", () => {
    expect(configuredSender("EllzLuxe Fragranz <orders@ellzluxefragranz.com>")).toBe(
      "EllzLuxe Fragranz <orders@ellzluxefragranz.com>",
    );
    expect(configuredSender("info@ellzluxefragranz.com")).toBe("info@ellzluxefragranz.com");
    expect(configuredSender("EllzLuxe Fragranz <onboarding@resend.dev>")).toBeUndefined();
    expect(configuredSender("not an email")).toBeUndefined();
    expect(configuredSender("  ")).toBeUndefined();
  });

  it("uses the address inside a display name for replies", () => {
    expect(replyAddress("EllzLuxe Fragranz <info@ellzluxefragranz.com>")).toBe("info@ellzluxefragranz.com");
    expect(replyAddress("onboarding@resend.dev")).toBeUndefined();
  });

  it("reads a Resend error without keeping a long body", () => {
    expect(resendErrorMessage(422, JSON.stringify({ message: "The domain is not verified." }))).toBe(
      "The domain is not verified.",
    );
    expect(resendErrorMessage(500, "<html>no</html>")).toBe("The email service returned 500.");
    expect(resendErrorMessage(400, JSON.stringify({ message: "x".repeat(400) }))).toHaveLength(180);
  });
});
