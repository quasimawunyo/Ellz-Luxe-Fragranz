import { describe, expect, it } from "vitest";
import { deliveryFromLabel, zoneFeeLabel } from "@/lib/delivery/zones";

describe("delivery zone labels", () => {
  it("does not show a bracketed fee to customers", () => {
    expect(zoneFeeLabel("[fee]")).toBe("Contact us for details");
    expect(deliveryFromLabel()).toBe("Contact us for details");
    expect(zoneFeeLabel("[fee]")).not.toMatch(/\[/);
    expect(deliveryFromLabel()).not.toMatch(/\[/);
  });
});
