import { describe, expect, it } from "vitest";
import { abroadRates, deliveryRates, deliverySummary, freeDeliveryFrom, ownWords, returnsSummary, type PublicDeliveryZone } from "../../../../packages/shared/src/storePromises";
import { defaultSettings } from "../services/settings.service.js";
import { quoteDelivery } from "./delivery.js";

const money = (amount: number) => `Rs ${amount}`;
const settings = { deliveryFee: 200, freeDeliveryThreshold: 5000 };
const zones: PublicDeliveryZone[] = [
  { cities: ["karachi", "dera ghazi khan"], baseShippingFee: 175, freeShippingThreshold: 6500, minDeliveryDays: 3, maxDeliveryDays: 5 },
  { cities: ["lahore", "karachi"], baseShippingFee: 0, freeShippingThreshold: 0, supportsCOD: false }
];

describe("delivery prices on the product page", () => {
  it("are the ones checkout charges, in every city and on both sides of the free amount", () => {
    const rates = deliveryRates(settings, zones);
    const checkoutZones = zones.map((zone) => ({ name: "Zone", ...zone }));
    for (const city of ["Karachi", "Dera Ghazi Khan", "Lahore", "Quetta"]) {
      const rate = rates.find((item) => item.cities.includes(city)) ?? rates.at(-1)!;
      for (const subtotal of [100, 4999, 5000, 6499, 6500]) {
        const quote = quoteDelivery({ zones: checkoutZones, settings, city, subtotal });
        expect([city, subtotal, rate.freeFrom > 0 && subtotal >= rate.freeFrom ? 0 : rate.fee, rate.cashOnDelivery, rate.days]).toEqual([city, subtotal, quote.fee, quote.cashOnDelivery, quote.estimatedDays]);
      }
    }
    expect(rates.map((rate) => rate.cities)).toEqual([["Karachi", "Dera Ghazi Khan"], ["Lahore"], []]);
  });

  it("are summed up without a promise that is wrong somewhere", () => {
    const summary = (own: typeof settings, list: PublicDeliveryZone[] = []) => deliverySummary(deliveryRates(own, list), money);
    expect(summary(settings)).toBe("Rs 200. Free on orders of Rs 5000 or more.");
    expect(summary({ deliveryFee: 200, freeDeliveryThreshold: 0 })).toBe("Rs 200.");
    expect(summary({ deliveryFee: 0, freeDeliveryThreshold: 0 })).toBe("Free delivery on every order.");
    // Karachi is only free from 6500, so no single amount is named.
    expect(summary(settings, zones.slice(0, 1))).toBe("Rs 175 to Rs 200, depending on your city.");
    expect(summary(settings, [{ cities: ["lahore"], baseShippingFee: 0 }])).toBe("Free to Rs 200, depending on your city. Free on orders of Rs 5000 or more.");
  });
});

describe("delivery prices for other countries", () => {
  const shop = { ...settings, country: "Pakistan" };
  const abroad: PublicDeliveryZone[] = [
    { cities: [], countries: ["Qatar", "United Arab Emirates"], baseShippingFee: 3500, estimatedDeliveryDays: "5-7 days", supportsCOD: false },
    { cities: [], countries: ["United Kingdom", "Qatar"], baseShippingFee: 6000, freeShippingThreshold: 40000, supportsCOD: false }
  ];

  it("are the ones checkout charges", () => {
    const all = [...zones, ...abroad];
    const rates = abroadRates(shop, all);
    expect(rates.map(({ countries }) => countries)).toEqual([["Qatar", "United Arab Emirates"], ["United Kingdom"]]);
    for (const rate of rates) for (const country of rate.countries) for (const subtotal of [100, 5000, 39999, 40000]) {
      const quote = quoteDelivery({ zones: all.map((zone) => ({ name: "Zone", ...zone })), settings: shop, country, subtotal });
      expect([country, subtotal, rate.freeFrom > 0 && subtotal >= rate.freeFrom ? 0 : rate.fee, rate.cashOnDelivery, rate.days]).toEqual([country, subtotal, quote.fee, quote.cashOnDelivery, quote.estimatedDays]);
    }
    // The prices at home stay what they were.
    expect(deliveryRates(shop, all)).toEqual(deliveryRates(shop, zones));
    expect(freeDeliveryFrom(deliveryRates(shop, abroad))).toBe(5000);
    expect(abroadRates({ country: "Qatar" }, abroad)[0]?.countries).toEqual(["United Arab Emirates"]);
  });

  it("stand in the short line too", () => {
    const line = (list: PublicDeliveryZone[]) => deliverySummary(deliveryRates(shop, list), money, abroadRates(shop, list));
    expect(line([])).toBe("Rs 200. Free on orders of Rs 5000 or more.");
    expect(line(abroad)).toBe("Rs 200. Free on orders of Rs 5000 or more. We also send to other countries, from Rs 3500.");
    expect(line([{ cities: [], countries: ["United Kingdom"], baseShippingFee: 0 }])).toBe("Rs 200. Free on orders of Rs 5000 or more. We also send to the United Kingdom.");
  });
});

describe("words about the store", () => {
  it("says nothing about returns when the store takes none", () => {
    expect(returnsSummary(0)).toBe("");
    expect(returnsSummary(undefined)).toBe("");
    expect(returnsSummary(1)).toBe("Within 1 day after delivery.");
    expect(returnsSummary(7)).toBe("Within 7 days after delivery.");
  });

  it("keeps the owner's words and drops the standard sentences", () => {
    expect(ownWords(" We exchange within a week. ")).toBe("We exchange within a week.");
    expect(ownWords("Eligible items can be exchanged according to store policy.")).toBe("");
    expect(ownWords(undefined)).toBe("");
  });

  it("does not give a new store promises it did not make", () => {
    const text = JSON.stringify(defaultSettings);
    expect(text).not.toMatch(/can be exchanged|exchange support|fast delivery/i);
  });
});
