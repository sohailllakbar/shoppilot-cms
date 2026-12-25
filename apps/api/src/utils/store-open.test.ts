import { describe, expect, it } from "vitest";
import { orderingClosedReason } from "./store-open.js";

describe("orderingClosedReason", () => {
  it("is open by default", () => {
    expect(orderingClosedReason(null)).toBeNull();
    expect(orderingClosedReason({})).toBeNull();
    expect(orderingClosedReason({ isStoreActive: true, maintenanceMode: false, maintenanceMessage: "Back soon" })).toBeNull();
  });

  it("closes for either switch and uses the store's own message", () => {
    expect(orderingClosedReason({ isStoreActive: false, maintenanceMessage: " Back after Eid " })).toBe("Back after Eid");
    expect(orderingClosedReason({ maintenanceMode: true, maintenanceMessage: "Back after Eid" })).toBe("Back after Eid");
  });

  it("still explains itself without a message", () => {
    expect(orderingClosedReason({ isStoreActive: false, maintenanceMessage: "  " })).toMatch(/not taking orders/);
  });
});
