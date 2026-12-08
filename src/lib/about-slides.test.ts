import { describe, expect, it } from "vitest";
import { nextSlide } from "@/lib/about-slides";

describe("nextSlide", () => {
  it("moves to the next photo in the middle of the set", () => {
    expect(nextSlide(1, 4)).toBe(2);
  });

  it("wraps the last photo back to the first", () => {
    expect(nextSlide(3, 4)).toBe(0);
  });

  it("stays on the only photo when there is one", () => {
    expect(nextSlide(0, 1)).toBe(0);
  });
});
