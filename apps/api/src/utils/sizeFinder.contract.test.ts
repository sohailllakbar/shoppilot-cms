import { describe, expect, it } from "vitest";
import { canFindSize, findSize, ringAcross, ringAround, sizeFinderFor, skinQuestions, skinTypeOf, usualRingChart } from "../../../../packages/shared/src/sizeFinder";
import { storeType } from "../../../../packages/shared/src/storeTypes";

const rings = ["5", "6", "7", "8", "9", "10"];
const shoes = ["36", "37", "38", "39", "40", "41"];
const ownRings = { unit: "" as const, note: "", columns: ["Inside, across (mm)"], rows: [{ size: "12", values: ["16.5"] }, { size: "14", values: ["17.2"] }, { size: "16", values: ["17.8"] }] };
const ownShoes = { unit: "" as const, note: "", columns: ["UK", "Foot length (cm)"], rows: [{ size: "36", values: ["3", "23"] }, { size: "37", values: ["4", "23.5-24"] }, { size: "38", values: ["5", "24.5"] }] };

describe("the ring size finder", () => {
  it("knows the usual US sizes", () => {
    // From the sizing tables that jewellers use.
    for (const [size, across, around] of [[5, 15.7, 49.3], [7, 17.3, 54.4], [10, 19.8, 62.1]] as const) {
      expect(Math.abs(ringAcross(size) - across)).toBeLessThan(0.1);
      expect(Math.abs(ringAround(size) - around)).toBeLessThan(0.3);
    }
    expect(usualRingChart(["7", "5", "Can be adjusted"]).rows).toEqual([{ size: "5", values: ["15.7", "49.3"] }, { size: "7", values: ["17.3", "54.4"] }]);
  });

  it("finds every size again from its own measure", () => {
    for (const size of rings) expect(findSize("ring", ringAround(Number(size)), rings)).toEqual({ size, reads: `US ${size}` });
  });

  it("takes the larger one between two sizes", () => {
    expect(findSize("ring", 55.8, rings)?.size).toBe("8");
    expect(findSize("ring", 54.7, rings)?.size).toBe("7");
  });

  it("says honestly when the shop does not have it", () => {
    expect(findSize("ring", 66, rings)).toEqual({ size: "", reads: "US 11.5" });
    expect(findSize("ring", 44, rings)).toEqual({ size: "", reads: "US 3" });
    expect(findSize("ring", 54.4, ["5", "9"])?.size).toBe("9");
    expect(findSize("ring", 5, rings)).toBeNull();
    expect(findSize("ring", Number.NaN, rings)).toBeNull();
  });

  it("believes the shop's own chart first", () => {
    expect(findSize("ring", 17.2 * Math.PI, ["12", "14", "16"], ownRings)).toEqual({ size: "14", reads: "14" });
    // The chart knows a size that this ring does not come in.
    expect(findSize("ring", 17.8 * Math.PI, ["12", "14"], ownRings)).toEqual({ size: "", reads: "16" });
  });

  it("stays away where sizes say nothing about millimetres", () => {
    expect(canFindSize("ring", rings)).toBe(true);
    expect(canFindSize("ring", ["S", "M"])).toBe(false);
    expect(canFindSize("ring", ["Can be adjusted"])).toBe(false);
    // Indian and European numbers are other sizes. Only a chart can explain them.
    expect(canFindSize("ring", ["16", "18"])).toBe(false);
    expect(canFindSize("ring", ["12", "14", "16"], ownRings)).toBe(true);
    expect(canFindSize("foot", ["UK 6"])).toBe(false);
    expect(canFindSize("ring", [])).toBe(false);
  });
});

describe("the shoe size finder", () => {
  it("knows the usual European sizes", () => {
    for (const [foot, size] of [[23, "37"], [24, "38"], [24.6, "39"], [25.8, "41"]] as const) expect(findSize("foot", foot, shoes)?.size, String(foot)).toBe(size);
    expect(findSize("foot", 28, shoes)).toEqual({ size: "", reads: "EU 44" });
    expect(findSize("foot", 240, shoes)).toBeNull();
  });

  it("believes the shop's own chart first, also when it names two numbers", () => {
    expect(findSize("foot", 24, ["36", "37", "38"], ownShoes)?.size).toBe("37");
    expect(findSize("foot", 24.3, ["36", "37", "38"], ownShoes)?.size).toBe("38");
  });
});

describe("the question about the skin", () => {
  const answers = (wash: string, pores: string, react = "never") => skinTypeOf({ wash, pores, react });

  it("waits for all answers", () => {
    expect(skinTypeOf({ wash: "tight", pores: "fine" })).toBeNull();
    for (const { answers: choices } of skinQuestions) expect(new Set(choices.map(([id]) => id)).size).toBe(choices.length);
  });

  it("speaks the words of the product form", () => {
    expect(answers("tight", "tight")).toEqual(["Dry"]);
    expect(answers("shiny", "nose")).toEqual(["Oily"]);
    expect(answers("fine", "fine")).toEqual(["Normal"]);
    expect(answers("nose", "nose")).toEqual(["Combination"]);
    expect(answers("tight", "shiny")).toEqual(["Combination"]);
    expect(answers("tight", "tight", "often")).toEqual(["Dry", "Sensitive"]);
    const known = storeType("skincare").facts.find(({ key }) => key === "skin-type")!.suggestions!;
    for (const type of ["Dry", "Oily", "Normal", "Combination", "Sensitive"]) expect(known).toContain(type);
  });
});

describe("which products get a size finder", () => {
  const option = (name: string, ...labels: string[]) => ({ id: "size", name, key: "size", type: "button" as const, order: 0, choices: labels.map((label) => ({ id: label, label, value: label, enabled: true })) }) as unknown as Parameters<typeof sizeFinderFor>[0];

  it("is there for rings and shoes, and never for a dress", () => {
    expect(sizeFinderFor(option("Ring size", ...rings), null, "jewellery")).toBe("ring");
    expect(sizeFinderFor(option("Ring size", "Can be adjusted"), null, "jewellery")).toBeNull();
    expect(sizeFinderFor(option("Size", ...shoes), null, "shoes")).toBe("foot");
    // Shoes in a clothes shop: only when the owner's chart says how long the foot is.
    expect(sizeFinderFor(option("Size", ...shoes), null, "clothes")).toBeNull();
    expect(sizeFinderFor(option("Size", "36", "37", "38"), ownShoes, "clothes")).toBe("foot");
    expect(sizeFinderFor(option("Size", "S", "M"), null, "clothes")).toBeNull();
    expect(sizeFinderFor(option("Earring size", "5", "6"), null, "jewellery")).toBeNull();
    expect(sizeFinderFor(undefined, null, "shoes")).toBeNull();
  });
});
