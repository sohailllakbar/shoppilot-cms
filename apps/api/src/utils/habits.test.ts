import { describe, expect, it } from "vitest";
import { places } from "../shopKits/places.js";
import { daysToSendBack, habitsOf, hasLargePrices, inAmerican, inAmericanUnits, paysAtTheDoor, priceText, shoeSizesOf, taxComesOnTop, withSign } from "./habits.js";

describe("what people are used to, by country", () => {
  it("writes a price with the sign close to it, and letters apart", () => {
    expect([priceText("£", 45), priceText("$", 45.5), priceText("Rs", 4500), priceText("AED", 1200), withSign("C$", "45K")]).toEqual(["£45", "$45.50", "Rs 4,500", "AED 1,200", "C$45K"]);
  });

  it("knows every country in which a shop can open", () => {
    const nobody = habitsOf("Atlantis");
    expect(places.filter(({ country }) => habitsOf(country) === nobody).map(({ country }) => country)).toEqual([]);
    expect(habitsOf("")).toBe(habitsOf("Pakistan"));
    expect(habitsOf("USA")).toBe(habitsOf("United States"));
  });

  it("has small examples where a shirt costs 45, and large ones where it costs thousands", () => {
    for (const { country, rate } of places) expect([country, hasLargePrices(country)]).toEqual([country, rate > 0.12]);
  });

  it("knows who pays at the door, and where a tax comes on top", () => {
    expect(["Pakistan", "", "United Kingdom", "United States"].map(paysAtTheDoor)).toEqual([true, true, false, false]);
    expect(["Pakistan", "", "United Kingdom", "United States", "Canada"].map(taxComesOnTop)).toEqual([false, false, false, true, true]);
    expect(["Pakistan", "", "United Kingdom", "United States", "Germany"].map(daysToSendBack)).toEqual([0, 0, 14, 0, 14]);
    expect(["Pakistan", "United Kingdom", "United States", "Germany"].map(shoeSizesOf)).toEqual(["EU", "UK", "US", "EU"]);
  });
});

describe("American words", () => {
  it("keep their first letter", () => {
    expect(inAmerican("Colour, favourites and grey parcels")).toBe("Color, favorites and gray packages");
    expect(inAmerican("Cancelled by the courier")).toBe("Canceled by the carrier");
  });

  it("never change the name of a place for a value", () => {
    expect(inAmerican("Courier: {courier}")).toBe("Carrier: {courier}");
  });

  it("leave words alone that only look alike", () => {
    expect(inAmerican("Greyhound, ticket, discoloured")).toBe("Greyhound, ticket, discolored");
  });

  it("measure in inches, pounds and fluid ounces", () => {
    expect(inAmericanUnits("30 x 40 cm, 50 ml, 2 kg")).toBe("12 x 15.5 in, 1.7 fl oz, 4.4 lb");
  });
});
