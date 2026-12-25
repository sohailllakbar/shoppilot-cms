import { describe, expect, it } from "vitest";
import { recommendSplitStyles } from "../../../../packages/shared/src/heroSplit/recommend";
import { splitStylePresets } from "../../../../packages/shared/src/heroSplit/presets";

describe("recommendSplitStyles", () => {
  it("picks the dark luxe look for a dark photo", () => {
    expect(recommendSplitStyles({ luminance: 0.2, saturation: 0.2, hue: 30 })[0]?.id).toBe("midnight_luxe");
  });
  it("picks sage for a green photo and clean for a bright neutral one", () => {
    expect(recommendSplitStyles({ luminance: 0.55, saturation: 0.3, hue: 120 })[0]?.id).toBe("sage_natural");
    expect(recommendSplitStyles({ luminance: 0.8, saturation: 0.1, hue: 40 })[0]?.id).toBe("minimal_clean");
  });
  it("always returns two real, distinct styles", () => {
    const ids = new Set(splitStylePresets.map((preset) => preset.id));
    for (const hue of [0, 60, 120, 200, 300]) {
      for (const luminance of [0.1, 0.5, 0.9]) {
        const picks = recommendSplitStyles({ luminance, saturation: 0.4, hue });
        expect(picks).toHaveLength(2);
        expect(new Set(picks.map((pick) => pick.id)).size).toBe(2);
        for (const pick of picks) expect(ids.has(pick.id)).toBe(true);
      }
    }
  });
});
