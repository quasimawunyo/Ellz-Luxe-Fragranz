import { describe, expect, it } from "vitest";
import { publicAuthError } from "@/lib/auth/errors";

describe("publicAuthError", () => {
  it("explains a leaked password without repeating the vendor message", () => {
    expect(publicAuthError("Password is known to be leaked and exists in HaveIBeenPwned.")).toBe(
      "That password has appeared in a public leak. Choose a different one with at least 8 characters.",
    );
  });

  it("does not repeat the sign-in provider's wording", () => {
    expect(publicAuthError("Invalid login credentials")).toBe("The email or password is not right.");
    expect(publicAuthError("Email not confirmed")).toBe("Confirm your email from the message we sent, then sign in.");
    expect(publicAuthError("User already registered")).toBe(
      "Check your email to confirm your account, or sign in if you already have one.",
    );
    expect(publicAuthError("something unexpected from the database")).toBe("That did not work. Please try again.");
  });
});
