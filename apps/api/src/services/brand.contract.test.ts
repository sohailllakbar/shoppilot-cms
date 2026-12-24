import { describe, expect, it } from "vitest";
import { brandCssVariables, brandPalette, defaultBrandColor, isTooLightForButtons } from "../../../../packages/shared/src/brand";
import { contrastRatio } from "../../../../packages/shared/src/heroCore/colors";

const ratio = (a: string, b: string) => contrastRatio(a, b) ?? 0;

describe("brandPalette", () => {
  it("keeps buttons and badges readable for any brand colour", () => {
    const steps = ["00", "33", "66", "99", "cc", "ff"];
    for (const r of steps) for (const g of steps) for (const b of steps) {
      const color = `#${r}${g}${b}`;
      const palette = brandPalette(color, color);
      expect(ratio(palette.brand, palette.onBrand), `button ${color}`).toBeGreaterThanOrEqual(4.4);
      expect(ratio(palette.brandHover, palette.onBrand), `hover ${color}`).toBeGreaterThanOrEqual(4.4);
      expect(ratio(palette.accent, palette.onAccent), `badge ${color}`).toBeGreaterThanOrEqual(4.4);
      expect(ratio(palette.brandInk, "#ffffff"), `outline ${color}`).toBeGreaterThanOrEqual(4.5);
      expect(palette.brandHover).not.toBe(palette.brand);
    }
  });

  it("puts dark text on yellow and white text on navy", () => {
    expect(brandPalette("#facc15", "#1e3a8a")).toMatchObject({ onBrand: defaultBrandColor, onAccent: "#ffffff" });
    expect(brandPalette("#fde047", "#1e3a8a")).toMatchObject({ brand: "#fde047", onBrand: defaultBrandColor });
  });

  it("never makes invisible buttons", () => {
    expect(isTooLightForButtons("#ffffff")).toBe(true);
    expect(brandPalette("#fffdf5", "#f59e0b").brand).toBe(defaultBrandColor);
    expect(brandPalette("red; }", undefined)).toMatchObject({ brand: defaultBrandColor, accent: defaultBrandColor });
  });

  it("writes plain channel numbers for CSS", () => {
    expect(brandCssVariables(brandPalette("#0f766e", "#f59e0b"))).toMatchObject({ "--brand": "15 118 110", "--accent": "245 158 11" });
  });
});
