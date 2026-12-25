import { describe, expect, it } from "vitest";
import { setCascadeValue } from "../../../../packages/shared/src/heroCore/cascade";
import { buildSplitCss } from "../../../../packages/shared/src/heroSplit/css";
import { cloneSplitConfig, createDefaultSplitConfig } from "../../../../packages/shared/src/heroSplit/defaults";
import { photoValueKeys, rowValueKeys, wordsValueKeys } from "../../../../packages/shared/src/heroSplit/normalize";
import { isPhotoPanel, isWordsPanel } from "../../../../packages/shared/src/heroSplit/panels";
import type { SplitConfig, SplitPhotoPanel, SplitWordsPanel } from "../../../../packages/shared/src/heroSplit/types";
import type { HeroDevice } from "../../../../packages/shared/src/heroCore/types";

/**
 * "No dummy controls", for the Split.
 *
 * The classic Split had three: Background Color, Border Radius and Section
 * Spacing sat in its Design panel and the website ignored every one of them. A
 * control that changes nothing is worse than a missing one: the merchant trusts
 * it. So every setting in the config has to be accounted for here, in one of
 * four ways:
 *   1. a *style* setting: changing it must change the generated stylesheet
 *      (swept below, one entry each);
 *   2. a *words/markup* setting: it changes the HTML, not the CSS, so it is
 *      checked in the browser sweep (the Step 1 checklist in the plan);
 *   3. a *host* or *identity* setting: the website reads it (visibility,
 *      schedule) or it names a panel;
 *   4. a *layer*: a holder of per-device overrides, swept key by key.
 * A setting that is none of these fails the last test in this file, which is the
 * point: add a setting, and you have to say how it is proven to work.
 * (Excluded from `tsc` like the other contract tests: it reaches outside `src`.)
 */

type Edit = (config: SplitConfig) => void;
type Sweep = { path: string; setup?: Edit; change: Edit };

const photo = (config: SplitConfig) => config.panels.find(isPhotoPanel) as SplitPhotoPanel;
const words = (config: SplitConfig) => config.panels.find(isWordsPanel) as SplitWordsPanel;

const customWidth: Edit = (c) => {
  c.row.frame.width = "custom";
};
const borderedPrimary: Edit = (c) => {
  words(c).buttons.primary.borderWidth = 2;
};
const solidSecondary: Edit = (c) => {
  words(c).buttons.secondary.variant = "solid";
};

const buttonSweeps = (which: "primary" | "secondary"): Sweep[] => {
  const solid: Edit | undefined = which === "secondary" ? solidSecondary : undefined;
  const bordered: Edit | undefined = which === "primary" ? borderedPrimary : undefined;
  const path = (key: string) => `words.buttons.${which}.${key}`;
  return [
    { path: path("variant"), change: (c) => { words(c).buttons[which].variant = which === "primary" ? "outline" : "solid"; } },
    { path: path("size"), change: (c) => { words(c).buttons[which].size = "sm"; } },
    { path: path("background"), setup: solid, change: (c) => { words(c).buttons[which].background = "#ff0000"; } },
    { path: path("color"), change: (c) => { words(c).buttons[which].color = "#ff0000"; } },
    { path: path("borderColor"), setup: bordered, change: (c) => { words(c).buttons[which].borderColor = "#ff0000"; } },
    { path: path("borderWidth"), change: (c) => { words(c).buttons[which].borderWidth = words(c).buttons[which].borderWidth === 3 ? 4 : 3; } },
    { path: path("radius"), change: (c) => { words(c).buttons[which].radius = 4; } },
    { path: path("hover"), change: (c) => { words(c).buttons[which].hover = "darken"; } }
  ];
};

const sweeps: Sweep[] = [
  // --- the row -----------------------------------------------------------------
  { path: "row.frame.width", change: (c) => { c.row.frame.width = "full"; } },
  { path: "row.frame.customWidth", setup: customWidth, change: (c) => { c.row.frame.customWidth = 900; } },
  { path: "row.frame.marginTop", change: (c) => { c.row.frame.marginTop = 60; } },
  { path: "row.frame.marginBottom", change: (c) => { c.row.frame.marginBottom = 60; } },
  { path: "row.gap", change: (c) => { c.row.gap = 20; } },

  // --- the photo panel -------------------------------------------------------------
  { path: "photo.fit", change: (c) => { photo(c).fit = "contain"; } },
  { path: "photo.fallbackColor", change: (c) => { photo(c).fallbackColor = "#ff0000"; } },
  { path: "photo.radius", change: (c) => { photo(c).radius = 4; } },
  { path: "photo.look.filter", change: (c) => { photo(c).look.filter = "mono"; } },
  { path: "photo.look.kenBurns", change: (c) => { photo(c).look.kenBurns = true; } },

  // --- the words panel ---------------------------------------------------------------
  { path: "words.background", change: (c) => { words(c).background.color = "#ff0000"; } },
  { path: "words.radius", change: (c) => { words(c).radius = 4; } },
  { path: "words.content.highlightPlacement", change: (c) => { words(c).content.highlightPlacement = "inline"; } },
  { path: "words.typography.fontFamily", change: (c) => { words(c).typography.fontFamily = "serif"; } },
  { path: "words.typography.headingWeight", change: (c) => { words(c).typography.headingWeight = 300; } },
  { path: "words.typography.headingLineHeight", change: (c) => { words(c).typography.headingLineHeight = 1.4; } },
  { path: "words.typography.headingLetterSpacing", change: (c) => { words(c).typography.headingLetterSpacing = 80; } },
  { path: "words.typography.headingColor", change: (c) => { words(c).typography.headingColor = "#ff0000"; } },
  { path: "words.typography.descriptionColor", change: (c) => { words(c).typography.descriptionColor = "#ff0000"; } },
  { path: "words.typography.eyebrowSize", change: (c) => { words(c).typography.eyebrowSize = 20; } },
  { path: "words.typography.eyebrowColor", change: (c) => { words(c).typography.eyebrowColor = "#ff0000"; } },
  { path: "words.typography.eyebrowUppercase", change: (c) => { words(c).typography.eyebrowUppercase = false; } },
  { path: "words.typography.highlightColor", change: (c) => { words(c).typography.highlightColor = "#ff0000"; } },
  { path: "words.typography.headingUppercase", change: (c) => { words(c).typography.headingUppercase = true; } },
  { path: "words.typography.headingItalic", change: (c) => { words(c).typography.headingItalic = true; } },
  { path: "words.typography.highlightStyle", change: (c) => { words(c).typography.highlightStyle = "marker"; } },
  { path: "words.typography.eyebrowStyle", change: (c) => { words(c).typography.eyebrowStyle = "pill"; } },
  // The promo pieces only exist once switched on; their look then follows these.
  { path: "words.promo.badge.style", setup: (c) => { words(c).promo.badge.enabled = true; }, change: (c) => { words(c).promo.badge.style = "outline"; } },
  { path: "words.promo.badge.background", change: (c) => { words(c).promo.badge.background = "#ff0000"; } },
  { path: "words.promo.badge.color", setup: (c) => { words(c).promo.badge.enabled = true; }, change: (c) => { words(c).promo.badge.color = "#ff0000"; } },
  { path: "words.buttons.gap", change: (c) => { words(c).buttons.gap = 30; } },
  { path: "words.buttons.align", change: (c) => { words(c).buttons.align = "center"; } },
  ...buttonSweeps("primary"),
  ...buttonSweeps("secondary"),

  // --- where it shows ---------------------------------------------------------------------
  { path: "visibility.devices.desktop", change: (c) => { c.visibility.devices.desktop = false; } },
  { path: "visibility.devices.tablet", change: (c) => { c.visibility.devices.tablet = false; } },
  { path: "visibility.devices.mobile", change: (c) => { c.visibility.devices.mobile = false; } }
];

/**
 * One value per per-device setting, each different from the default, applied to
 * every device. Some settings only mean something in one arrangement (a ratio
 * shares a *side-by-side* row; the stacking order only applies to a *stacked*
 * one), so those name the arrangement the device has to be in first.
 */
type DeviceChange = { value: unknown; needs?: "side_by_side" | "stacked"; valueFor?: (device: HeroDevice) => unknown };

const rowChanges: Record<string, DeviceChange> = {
  // A phone is already stacked by default, so for it the change is the opposite.
  arrangement: { value: "stacked", valueFor: (device) => (device === "mobile" ? "side_by_side" : "stacked") },
  ratio: { value: "60_40", needs: "side_by_side" },
  height: { value: { preset: "compact", custom: 620 } },
  stackOrder: { value: "words_first", needs: "stacked" }
};

const photoChanges: Record<string, DeviceChange> = {
  focal: { value: { x: 10, y: 90 } },
  zoom: { value: 150 }
};

const wordsChanges: Record<string, DeviceChange> = {
  align: { value: "center" },
  position: { value: "bottom" },
  paddingX: { value: 16 },
  paddingY: { value: 16 },
  contentMaxWidth: { value: 480 },
  contentGap: { value: 44 },
  headingSize: { value: 40 },
  descriptionSize: { value: 26 },
  buttonsLayout: { value: "stacked" },
  buttonsFullWidth: { value: true },
  showEyebrow: { value: false },
  showHighlight: { value: false },
  showDescription: { value: false },
  showPrimaryButton: { value: false },
  showSecondaryButton: { value: true }
};

const withArrangement = (config: SplitConfig, device: HeroDevice, arrangement: "side_by_side" | "stacked") => {
  config.row.responsive = setCascadeValue(config.row.responsive, device, "arrangement", arrangement);
};

const prepared = (setup?: Edit) => {
  const config = createDefaultSplitConfig();
  setup?.(config);
  return config;
};

describe("every split style setting changes the stylesheet", () => {
  it.each(sweeps.map((sweep) => [sweep.path, sweep] as const))("%s", (_path, sweep) => {
    const before = prepared(sweep.setup);
    const after = cloneSplitConfig(before);
    sweep.change(after);
    expect(buildSplitCss(after)).not.toBe(buildSplitCss(before));
  });

  it("covers every per-device setting of the row, the photo and the words", () => {
    expect(Object.keys(rowChanges).sort()).toEqual([...rowValueKeys].sort());
    expect(Object.keys(photoChanges).sort()).toEqual([...photoValueKeys].sort());
    expect(Object.keys(wordsChanges).sort()).toEqual([...wordsValueKeys].sort());
  });

  const devices: HeroDevice[] = ["desktop", "tablet", "mobile"];
  for (const device of devices) {
    it.each(Object.entries(rowChanges))(`${device} row: %s`, (key, change) => {
      const before = createDefaultSplitConfig();
      if (change.needs) withArrangement(before, device, change.needs);
      const after = cloneSplitConfig(before);
      after.row.responsive = setCascadeValue(after.row.responsive, device, key as never, (change.valueFor ? change.valueFor(device) : change.value) as never);
      expect(buildSplitCss(after)).not.toBe(buildSplitCss(before));
    });

    it.each(Object.entries(photoChanges))(`${device} photo: %s`, (key, change) => {
      const before = createDefaultSplitConfig();
      const after = cloneSplitConfig(before);
      const panel = photo(after);
      panel.responsive = setCascadeValue(panel.responsive, device, key as never, change.value as never);
      expect(buildSplitCss(after)).not.toBe(buildSplitCss(before));
    });

    it.each(Object.entries(wordsChanges))(`${device} words: %s`, (key, change) => {
      const before = createDefaultSplitConfig();
      const after = cloneSplitConfig(before);
      const panel = words(after);
      // Phones default to stacked, full-width buttons, so an explicit phone choice must be the opposite.
      const phoneDefault: Record<string, unknown> = { buttonsLayout: "inline", buttonsFullWidth: false };
      const value = device === "mobile" && key in phoneDefault ? phoneDefault[key] : change.value;
      panel.responsive = setCascadeValue(panel.responsive, device, key as never, value as never);
      expect(buildSplitCss(after)).not.toBe(buildSplitCss(before));
    });
  }
});

describe("every split setting is accounted for", () => {
  /** Changes the HTML rather than the CSS: proven in the browser sweep. */
  const markup = [
    "photo.images",
    "photo.altText",
    "words.content.eyebrow",
    "words.content.heading",
    "words.content.highlight",
    "words.content.description",
    "words.buttons.primary.label",
    "words.buttons.primary.link",
    "words.buttons.primary.icon",
    "words.buttons.primary.iconPosition",
    "words.buttons.primary.newTab",
    "words.buttons.secondary.label",
    "words.buttons.secondary.link",
    "words.buttons.secondary.icon",
    "words.buttons.secondary.iconPosition",
    "words.buttons.secondary.newTab",
    "advanced"
  ];
  /** Read by the website or the publish step, or only name a panel. */
  /** Words the pieces of the sale toolkit show: they change the HTML, not the CSS. */
  const promoMarkup = ["words.promo.badge.enabled", "words.promo.badge.text", "words.promo.countdown", "words.promo.trust"];
  const host = [...promoMarkup, "schemaVersion", "layout", "visibility.enabled", "schedule", "photo.id", "photo.kind", "words.id", "words.kind"];
  /** Holders of per-device overrides and words; their keys are swept above. */
  const layers = ["row.responsive.tablet", "row.responsive.mobile", "photo.responsive.tablet", "photo.responsive.mobile", "words.responsive.tablet", "words.responsive.mobile", "words.copy.tablet", "words.copy.mobile"];

  const leaves = (value: unknown, prefix: string, out: string[] = []): string[] => {
    const isBranch = value !== null && typeof value === "object" && !Array.isArray(value) && Object.keys(value as object).length > 0;
    if (!isBranch) {
      out.push(prefix);
      return out;
    }
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) leaves(entry, prefix ? `${prefix}.${key}` : key, out);
    return out;
  };

  /** Every setting of the default split, with each panel named by its kind (`photo.…`, `words.…`). */
  const allLeaves = () => {
    const config = createDefaultSplitConfig();
    const { panels, ...rest } = config;
    const found = leaves(rest, "");
    for (const panel of panels) found.push(...leaves({ ...panel }, panel.kind).filter((path) => path !== `${panel.kind}`));
    return found;
  };

  const within = (path: string, entry: string) => path === entry || path.startsWith(`${entry}.`);
  const swept = sweeps.map((sweep) => sweep.path);
  const deviceKeys: Array<[string, readonly string[]]> = [
    ["row.responsive.base.", rowValueKeys],
    ["photo.responsive.base.", photoValueKeys],
    ["words.responsive.base.", wordsValueKeys]
  ];

  it("has no setting that nothing proves works", () => {
    const unaccounted = allLeaves().filter((path) => {
      if (swept.some((entry) => within(path, entry))) return false;
      if ([...markup, ...host, ...layers].some((entry) => within(path, entry))) return false;
      if (deviceKeys.some(([prefix, keys]) => path.startsWith(prefix) && keys.includes(path.slice(prefix.length).split(".")[0]!))) return false;
      return true;
    });
    expect(unaccounted, `Not covered by the control sweep: ${unaccounted.join(", ")}`).toEqual([]);
  });

  it("only lists settings that exist", () => {
    const real = new Set(allLeaves());
    const exists = (entry: string) => [...real].some((path) => within(path, entry));
    const missing = [...swept, ...markup, ...host, ...layers].filter((entry) => !exists(entry));
    expect(missing).toEqual([]);
  });
});
