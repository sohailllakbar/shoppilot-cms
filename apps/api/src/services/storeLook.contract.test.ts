import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { brandPalette } from "../../../../packages/shared/src/brand";
import { contrastRatio } from "../../../../packages/shared/src/heroCore/colors";
import { defaultLookId, dressCssVariables, storeLook, storeLooks } from "../../../../packages/shared/src/storeLook";
import { storeLookIds } from "../models/settings.model.js";
import { updateSettingsSchema } from "../validations/settings.validation.js";
import { defaultSettings } from "./settings.service.js";

const hex = (channels: string) => `#${channels.split(" ").map((part) => Number(part).toString(16).padStart(2, "0")).join("")}`;
const ratio = (a: string, b: string) => contrastRatio(a, b) ?? 0;

describe("the look of a store", () => {
  it("saves every look the store knows, and nothing else", () => {
    expect(storeLooks.map((look) => look.id)).toEqual([...storeLookIds]);
    expect(updateSettingsSchema.safeParse({ body: { storeLook: "fine" } }).success).toBe(true);
    const wrong = updateSettingsSchema.safeParse({ body: { storeLook: "neon" } });
    expect(wrong.error?.issues[0]?.message).toMatch(/look/i);
  });

  it("leaves a store that never chose as it is", () => {
    expect(defaultSettings.storeLook).toBe(defaultLookId);
    expect(storeLook(undefined).id).toBe(defaultLookId);
    expect(storeLook("gone").id).toBe(defaultLookId);
  });

  it("starts the page in the standard look, before the store's own arrives", () => {
    const css = readFileSync(fileURLToPath(new URL("../../../storefront/src/index.css", import.meta.url)), "utf8");
    for (const [name, value] of Object.entries(dressCssVariables({}))) expect(css, name).toContain(`${name}: ${value};`);
  });

  it("sets the same things in every look, so nothing of the last one stays", () => {
    const names = Object.keys(dressCssVariables({}));
    for (const look of storeLooks) {
      const variables = dressCssVariables({ storeLook: look.id });
      expect(Object.keys(variables)).toEqual(names);
      expect(Object.values(variables).join(" ")).not.toMatch(/undefined|NaN|[<;{}]/);
    }
  });

  it.each(storeLooks.map((look) => [look.name, look] as const))("%s is easy to read", (_, look) => {
    const variables = dressCssVariables({ storeLook: look.id, primaryColor: look.pairs[0]!.primary, secondaryColor: look.pairs[0]!.secondary });
    const grounds = [look.colours.page, look.colours.soft];
    for (const ground of grounds) for (const step of [600, 700, 800, 900, 950]) expect(ratio(hex(variables[`--grey-${step}`]!), ground), `grey ${step} on ${ground}`).toBeGreaterThanOrEqual(4.5);
    expect(ratio(hex(variables["--grey-500"]!), look.colours.page), "quiet grey").toBeGreaterThanOrEqual(4.5);
    expect(look.pairs).toHaveLength(3);
    for (const pair of look.pairs) {
      const palette = brandPalette(pair.primary, pair.secondary, look.colours.page);
      expect(palette.brand, `${pair.name} is used as it is`).toBe(pair.primary);
      expect(ratio(palette.brand, look.colours.page), `${pair.name} button on the page`).toBeGreaterThanOrEqual(4.5);
      expect(ratio(palette.brand, palette.onBrand), `${pair.name} button words`).toBeGreaterThanOrEqual(4.5);
      expect(ratio(palette.accent, palette.onAccent), `${pair.name} label words`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
