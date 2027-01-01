import { describe, expect, it } from "vitest";
import { deliveryCountries, normalizeCity, quoteDelivery, type DeliveryZone } from "./delivery.js";

const settings = { deliveryFee: 200, freeDeliveryThreshold: 5000, currencySymbol: "Rs", country: "Pakistan" };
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

describe("delivery to other countries", () => {
  const gulf: DeliveryZone = { name: "Gulf", cities: [], countries: ["United Arab Emirates", "Qatar"], baseShippingFee: 3500, supportsCOD: false, estimatedDeliveryDays: "5-7 days" };
  const west: DeliveryZone = { name: "West", cities: [], countries: ["United Kingdom"], baseShippingFee: 6000, freeShippingThreshold: 40000, supportsCOD: false, minOrderAmount: 5000 };
  const zones = [karachi, gulf, west];
  const send = (country: string | undefined, subtotal = 9000, city?: string) => quoteDelivery({ zones, settings, country, city, subtotal });

  it("costs what the shop says for that country, whatever the city is called", () => {
    expect(send("Qatar")).toMatchObject({ fee: 3500, country: "Qatar", isAbroad: true, isSentTo: true, cityNeeded: false, cashOnDelivery: false, estimatedDays: "5-7 days", problem: "" });
    // There is a Karachi price at home, and it stays at home.
    expect(send("UAE", 9000, "Karachi")).toMatchObject({ fee: 3500, country: "United Arab Emirates" });
  });

  it("is only free when the shop says so for that country", () => {
    expect(send(undefined, 9000, "Multan").fee).toBe(0);
    expect(send("Qatar", 900000)).toMatchObject({ fee: 3500, freeFrom: 0 });
    expect([send("United Kingdom", 39999).fee, send("United Kingdom", 40000).fee]).toEqual([6000, 0]);
    expect(send("United Kingdom", 1000).problem).toContain("Orders to the United Kingdom start from Rs 5,000");
  });

  it("is refused where the shop does not send", () => {
    expect(send("Germany")).toMatchObject({ fee: 0, isSentTo: false, problem: "We do not deliver to Germany yet." });
    expect(quoteDelivery({ zones: [], settings, country: "Qatar", subtotal: 100 }).isSentTo).toBe(false);
  });

  it("changes nothing at home", () => {
    for (const country of [undefined, "", "Pakistan", " pakistan "]) {
      for (const city of ["Karachi", "Multan", undefined]) expect(send(country, 2500, city)).toEqual(quoteDelivery({ zones: [karachi], settings, city, subtotal: 2500 }));
    }
    // Prices for other countries are no reason to ask for the city.
    expect(quoteDelivery({ zones: [gulf], settings, subtotal: 100 })).toMatchObject({ fee: 200, cityNeeded: false });
  });

  it("offers every country once, its own first", () => {
    expect(deliveryCountries({ zones, settings })).toEqual(["Pakistan", "Qatar", "United Arab Emirates", "United Kingdom"]);
    expect(deliveryCountries({ zones: [karachi], settings })).toEqual(["Pakistan"]);
    // A shop that has moved to London sends there at home prices, also when it has not cleaned up its list.
    const moved = { ...settings, country: "UK" };
    expect(deliveryCountries({ zones, settings: moved })).toEqual(["United Kingdom", "Qatar", "United Arab Emirates"]);
    expect(quoteDelivery({ zones, settings: moved, country: "United Kingdom", city: "Leeds", subtotal: 100 })).toMatchObject({ fee: 200, isAbroad: false });
  });
});
