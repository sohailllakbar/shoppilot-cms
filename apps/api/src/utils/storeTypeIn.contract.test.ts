import { afterEach, describe, expect, it } from "vitest";
import { chartValueIn } from "../../../../packages/shared/src/sizeChart";
import { findSize } from "../../../../packages/shared/src/sizeFinder";
import { storeType, storeTypes } from "../../../../packages/shared/src/storeTypes";
import { formatDate, joinWords, say, setWords, t } from "../../../../packages/shared/src/words";
import { saleEndText } from "../../../../packages/shared/src/saleEnd";
import { us } from "../../../../packages/shared/src/words/us";
import { shopKits } from "../shopKits/index.js";
import { kitIn } from "../shopKits/kitIn.js";
import { placeOf } from "../shopKits/places.js";

const shopIn = (country: string) => setWords(() => ({ language: "en", isRtl: false, list: country === "United States" ? { ...us } : {}, country }));
afterEach(() => setWords(() => undefined));

const textsOf = (value: unknown): string[] => (typeof value === "string" ? [value] : value && typeof value === "object" ? Object.entries(value).flatMap(([key, each]) => (["id", "key", "look", "points"].includes(key) ? [] : textsOf(each))) : []);

describe("what a trade asks, by country", () => {
  it("stays as it was in Pakistan", () => {
    const before = storeTypes.map(({ id }) => storeType(id));
    expect(before).toEqual(storeTypes);
    shopIn("Pakistan");
    expect(storeTypes.map(({ id }) => storeType(id))).toEqual(storeTypes);
  });

  it("gives the same object each time, so that no page draws itself again for nothing", () => {
    shopIn("United Kingdom");
    expect(storeType("shoes")).toBe(storeType("shoes"));
  });

  it("knows nothing from Pakistan in London and New York", () => {
    for (const country of ["United Kingdom", "United States"]) {
      shopIn(country);
      const texts = storeTypes.flatMap(({ id }) => textsOf(storeType(id)));
      expect(texts.filter((text) => /dupatta|lawn|khaddar|stitching|unstitched|eid\b|attar/i.test(text))).toEqual([]);
    }
    const american = storeTypes.flatMap(({ id }) => textsOf(storeType(id)));
    expect(american.filter((text) => /colour|grey|jewellery|trousers|\d (?:cm|ml|kg)\b/i.test(text))).toEqual([]);
  });

  it("has the shoe and ring sizes that stand on the box", () => {
    shopIn("United Kingdom");
    expect(storeType("shoes").size!.suggestions).toContain("6");
    expect(storeType("jewellery").size!.suggestions).toContain("N");
    shopIn("United States");
    expect(storeType("shoes").size!.sets!.map(([label]) => label).join()).toMatch(/Women/);
    expect(storeType("jewellery").size!.suggestions).toContain("7");
  });
});

describe("a size guide, by country", () => {
  const chartOf = (country: string, type: "shoes" | "jewellery", key: string) => kitIn(shopKits[type], placeOf(country)).categories.find((category) => category.key === key)!.sizeChart!;
  const finderChart = (chart: ReturnType<typeof chartOf>) => ({ ...chart, rows: chart.rows.map(([size = "", ...values]) => ({ size, values })) });

  it("finds the shoe of a foot with the chart that came with the shop", () => {
    for (const [country, expected] of [["Pakistan", "40"], ["United Kingdom", "6.5"], ["United States", "8.5"]] as const) {
      shopIn(country);
      const chart = finderChart(chartOf(country, "shoes", "sneakers"));
      expect(findSize("foot", 25.3, chart.rows.map(({ size }) => size), chart)?.size, country).toBe(expected);
    }
  });

  it("finds a ring by its letter in London", () => {
    shopIn("United Kingdom");
    const chart = finderChart(chartOf("United Kingdom", "jewellery", "rings"));
    expect(findSize("ring", 54.4, chart.rows.map(({ size }) => size), chart)?.size).toBe("N ½");
  });

  it("changes lengths and never the name of a size", () => {
    const chart = { unit: "cm" as const, columns: ["Foot length", "EU", "Hips"] };
    expect([chartValueIn(chart, 0, "25.4", "in"), chartValueIn(chart, 1, "40", "in"), chartValueIn(chart, 2, "94", "in")]).toEqual(["10", "40", "37"]);
    expect(chartValueIn({ ...chart, unit: "in" }, 0, "9.8", "cm")).toBe("24.9");
  });
});

describe("days and words, by country", () => {
  const day = "2027-01-05T12:00:00Z";
  it("writes a day as people do there", () => {
    const write = () => formatDate(day, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    const pakistan = write();
    shopIn("Pakistan");
    expect(write()).toBe(pakistan);
    shopIn("United Kingdom");
    expect(write()).toBe("5 January 2027");
    shopIn("United States");
    expect(write()).toBe("January 5, 2027");
    expect(saleEndText("2027-01-09T20:00:00Z", "America/New_York", new Date(day))).toBe("Sale ends on Saturday, January 9");
    expect(joinWords(["Red", "blue", "green"])).toBe("Red, blue, and green");
  });

  it("changes our own words, and leaves the ones of an owner alone", () => {
    shopIn("United States");
    expect(t("Name, colour or category")).toBe("Name, color or category");
    expect(say`Remove colour ${"Grey parcel"}`).toBe("Remove color Grey parcel");
    expect(t("{name} is sold out", { name: "Grey scarf" })).toBe("Grey scarf is sold out");
    shopIn("United Kingdom");
    expect(t("Name, colour or category")).toBe("Name, colour or category");
  });
});
