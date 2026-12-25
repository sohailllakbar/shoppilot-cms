import { describe, expect, it } from "vitest";
import { normalizeCity, quoteDelivery, type DeliveryZone } from "./delivery.js";

const settings = { deliveryFee: 200, freeDeliveryThreshold: 5000, currencySymbol: "Rs" };
const karachi: DeliveryZone = { name: "Karachi", cities: ["karachi"], baseShippingFee: 100, freeShippingThreshold: 3000, supportsCOD: true };
const north: DeliveryZone = { name: "North", cities: ["gilgit", "d.g. khan"], baseShippingFee: 450, supportsCOD: false, minOrderAmount: 2000, maxOrderAmount: 50000, minDeliveryDays: 5, maxDeliveryDays: 8 };
const quote = (city: string | undefined, subtotal = 2500, zones = [karachi, north]) => quoteDelivery({ zones, settings, city, subtotal });

describe("quoteDelivery", () => {
  it("charges the zone's fee for its cities, however the city is typed", () => {
    expect(quote("  KARACHI ").fee).toBe(100);
    expect(quote("DG  Khan").fee).toBe(450);
    expect(normalizeCity("Lahore, ")).toBe("lahore");
  });

  it("charges the Settings fee for a city in no zone, and for a store without zones", () => {
    expect(quote("Multan")).toMatchObject({ fee: 200, zoneName: null, cashOnDelivery: true, problem: "" });
    expect(quote(undefined, 2500, [])).toMatchObject({ fee: 200, cityNeeded: false });
    // Part of a name is not a match.
    expect(quote("Karachi Cantt").fee).toBe(200);
  });

  it("asks for the city instead of guessing when zones exist", () => {
    expect(quote(undefined)).toMatchObject({ fee: 0, cityNeeded: true });
    expect(quote("   ").cityNeeded).toBe(true);
  });

  it("uses the zone's free delivery amount, or the store's when the zone has none", () => {
    expect(quote("Karachi", 3000).fee).toBe(0);
    expect(quote("Gilgit", 4999).fee).toBe(450);
    expect(quote("Gilgit", 5000).fee).toBe(0);
  });

  it("reports cash on delivery, days and order limits of the zone", () => {
    expect(quote("Gilgit")).toMatchObject({ cashOnDelivery: false, estimatedDays: "5-8 days", problem: "" });
    expect(quote("Gilgit", 1500).problem).toContain("Orders to Gilgit start from Rs 2,000");
    expect(quote("Gilgit", 60000).problem).toContain("up to Rs 50,000");
  });
});
