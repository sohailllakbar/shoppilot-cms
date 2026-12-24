import { describe, expect, it } from "vitest";
import { applySplitStyle, splitStylePresets } from "../../../../packages/shared/src/heroSplit/presets";
import { cloneSplitConfig, createDefaultSplitConfig } from "../../../../packages/shared/src/heroSplit/defaults";
import { normalizeSplitConfig } from "../../../../packages/shared/src/heroSplit/normalize";
import { buildSplitCss } from "../../../../packages/shared/src/heroSplit/css";
import type { SplitConfig, SplitPhotoPanel, SplitWordsPanel } from "../../../../packages/shared/src/heroSplit/types";
import { publishableSplitSchema } from "./heroSplit.validation.js";

const base = (): SplitConfig => {
  const config = cloneSplitConfig(createDefaultSplitConfig());
  (config.panels.find((p) => p.kind === "photo") as SplitPhotoPanel).images.desktop = { url: "https://res.cloudinary.com/demo/image/upload/v1/a.jpg", width: 2000, height: 1200 };
  const words = config.panels.find((p) => p.kind === "words") as SplitWordsPanel;
  words.content.heading = "My own words";
  words.buttons.primary.label = "My button";
  return config;
};

describe("split styles", () => {
  it("offers eight differently-composed styles", () => {
    expect(splitStylePresets).toHaveLength(8);
    const fingerprints = splitStylePresets.map((preset) => {
      const config = applySplitStyle(base(), preset.id);
      return JSON.stringify([config.panels.map((p) => p.kind), config.row.responsive.base.ratio, config.row.gap, (config.panels.find((p) => p.kind === "words") as SplitWordsPanel).background.color]);
    });
    expect(new Set(fingerprints).size).toBe(8);
  });

  it.each(splitStylePresets.map((preset) => [preset.id]))("%s is valid, stable and publishable, and keeps the merchant's content", (id) => {
    const config = applySplitStyle(base(), id);
    expect(normalizeSplitConfig(config)).toEqual(config);
    const parsed = publishableSplitSchema.safeParse(config);
    expect(parsed.success, JSON.stringify(parsed.success ? "" : parsed.error.issues)).toBe(true);
    const words = config.panels.find((p) => p.kind === "words") as SplitWordsPanel;
    expect(words.content.heading).toBe("My own words");
    expect(words.buttons.primary.label).toBe("My button");
    expect(buildSplitCss(config)).toContain("spl__heading");
  });

  it("does not change the config it is given", () => {
    const original = base();
    const copy = cloneSplitConfig(original);
    applySplitStyle(original, "midnight_luxe");
    expect(original).toEqual(copy);
  });

  it("the sale style switches the sale toolkit on", () => {
    const words = applySplitStyle(base(), "sale_spotlight").panels.find((p) => p.kind === "words") as SplitWordsPanel;
    expect(words.promo.badge.enabled && words.promo.countdown.enabled && words.promo.trust.enabled).toBe(true);
  });
});
