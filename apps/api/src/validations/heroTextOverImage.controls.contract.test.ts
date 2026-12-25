import { describe, expect, it } from "vitest";
import { buildHeroCss } from "../../../../packages/shared/src/heroTextOverImage/css";
import { cloneConfig, createDefaultConfig } from "../../../../packages/shared/src/heroTextOverImage/defaults";
import { deviceValueKeys } from "../../../../packages/shared/src/heroTextOverImage/normalize";
import { applyOverlayPreset } from "../../../../packages/shared/src/heroTextOverImage/overlay";
import { setDeviceValue } from "../../../../packages/shared/src/heroTextOverImage/responsive";
import type { HeroDevice, TextOverImageConfig } from "../../../../packages/shared/src/heroTextOverImage/types";

/**
 * "No dummy controls."
 *
 * A control that changes nothing is worse than a missing one: the merchant
 * trusts it. This is how one slipped through before — the heading box took
 * Enter, saved the line break, and the page quietly ignored it.
 *
 * Every setting in the config has to be accounted for here, in one of four ways:
 *   1. a *style* setting: changing it must change the generated stylesheet
 *      (swept below, one entry each);
 *   2. a *words/markup* setting: it changes the HTML, not the CSS, so it is
 *      checked in the browser sweep (see the Step 1 checklist in the plan);
 *   3. a *host* setting: the website reads it (visibility switch, schedule);
 *   4. a *layer*: a container of per-device overrides, swept key by key.
 * A setting that is none of these fails the last test in this file, which is
 * the point: add a setting, and you have to say how it is proven to work.
 * (Excluded from `tsc` like the other contract tests: it reaches outside `src`.)
 */

type Edit = (config: TextOverImageConfig) => void;
type Sweep = { path: string; setup?: Edit; change: Edit };

const solidOverlay: Edit = (c) => {
  c.overlay = applyOverlayPreset("balanced");
};
const radialOverlay: Edit = (c) => {
  c.overlay = applyOverlayPreset("left_gradient");
  c.overlay.type = "radial";
};
const customWidth: Edit = (c) => {
  c.frame.width = "custom";
};
const panelOn: Edit = (c) => {
  c.panel.enabled = true;
};
const solidSecondary: Edit = (c) => {
  c.buttons.secondary.variant = "solid";
};
const outlinedPrimary: Edit = (c) => {
  c.buttons.primary.borderWidth = 2;
};

const buttonSweeps = (which: "primary" | "secondary"): Sweep[] => {
  const solid: Edit | undefined = which === "secondary" ? solidSecondary : undefined;
  const bordered: Edit = which === "primary" ? outlinedPrimary : (c) => c;
  return [
    { path: `buttons.${which}.variant`, change: (c) => { c.buttons[which].variant = which === "primary" ? "outline" : "solid"; } },
    { path: `buttons.${which}.size`, change: (c) => { c.buttons[which].size = "sm"; } },
    { path: `buttons.${which}.background`, setup: solid, change: (c) => { c.buttons[which].background = "#ff0000"; } },
    { path: `buttons.${which}.color`, change: (c) => { c.buttons[which].color = "#ff0000"; } },
    { path: `buttons.${which}.borderColor`, setup: bordered, change: (c) => { c.buttons[which].borderColor = "#ff0000"; } },
    { path: `buttons.${which}.borderWidth`, change: (c) => { c.buttons[which].borderWidth = c.buttons[which].borderWidth === 3 ? 4 : 3; } },
    { path: `buttons.${which}.radius`, change: (c) => { c.buttons[which].radius = 4; } },
    { path: `buttons.${which}.hover`, change: (c) => { c.buttons[which].hover = "darken"; } }
  ];
};

const sweeps: Sweep[] = [
  // --- typography ---------------------------------------------------------
  { path: "typography.fontFamily", change: (c) => { c.typography.fontFamily = "serif"; } },
  { path: "typography.headingWeight", change: (c) => { c.typography.headingWeight = 300; } },
  { path: "typography.headingLineHeight", change: (c) => { c.typography.headingLineHeight = 1.4; } },
  { path: "typography.headingLetterSpacing", change: (c) => { c.typography.headingLetterSpacing = 80; } },
  { path: "typography.headingColor", change: (c) => { c.typography.headingColor = "#ff0000"; } },
  { path: "typography.descriptionColor", change: (c) => { c.typography.descriptionColor = "#ff0000"; } },
  { path: "typography.eyebrowSize", change: (c) => { c.typography.eyebrowSize = 20; } },
  { path: "typography.eyebrowColor", change: (c) => { c.typography.eyebrowColor = "#ff0000"; } },
  { path: "typography.eyebrowUppercase", change: (c) => { c.typography.eyebrowUppercase = false; } },
  { path: "typography.highlightColor", change: (c) => { c.typography.highlightColor = "#ff0000"; } },
  { path: "typography.headingUppercase", change: (c) => { c.typography.headingUppercase = true; } },
  { path: "typography.headingItalic", change: (c) => { c.typography.headingItalic = true; } },
  { path: "typography.highlightStyle", change: (c) => { c.typography.highlightStyle = "marker"; } },
  { path: "typography.eyebrowStyle", change: (c) => { c.typography.eyebrowStyle = "pill"; } },
  { path: "typography.textShadow", change: (c) => { c.typography.textShadow = "strong"; } },
  { path: "content.highlightPlacement", change: (c) => { c.content.highlightPlacement = "inline"; } },

  // --- photo ----------------------------------------------------------------
  { path: "background.fit", change: (c) => { c.background.fit = "contain"; } },
  { path: "background.fallbackColor", change: (c) => { c.background.fallbackColor = "#ff0000"; } },

  // --- frame ----------------------------------------------------------------
  { path: "frame.width", change: (c) => { c.frame.width = "contained"; } },
  { path: "frame.customWidth", setup: customWidth, change: (c) => { c.frame.customWidth = 900; } },
  { path: "frame.marginTop", change: (c) => { c.frame.marginTop = 24; } },
  { path: "frame.marginBottom", change: (c) => { c.frame.marginBottom = 24; } },
  { path: "frame.radius", change: (c) => { c.frame.radius = 24; } },
  { path: "frame.contentOffsetX", change: (c) => { c.frame.contentOffsetX = 30; } },
  { path: "frame.contentOffsetY", change: (c) => { c.frame.contentOffsetY = 30; } },

  // --- overlay ----------------------------------------------------------------
  { path: "overlay.enabled", change: (c) => { c.overlay.enabled = false; } },
  { path: "overlay.preset", change: (c) => { c.overlay = applyOverlayPreset("strong"); } },
  { path: "overlay.type", change: (c) => { c.overlay.type = "radial"; } },
  { path: "overlay.color", setup: solidOverlay, change: (c) => { c.overlay.color = "#ff0000"; } },
  { path: "overlay.opacity", change: (c) => { c.overlay.opacity = 50; } },
  { path: "overlay.angle", change: (c) => { c.overlay.angle = 45; } },
  { path: "overlay.radialPosition", setup: radialOverlay, change: (c) => { c.overlay.radialPosition = "bottom_right"; } },
  { path: "overlay.stops", change: (c) => { c.overlay.stops[0] = { ...c.overlay.stops[0]!, opacity: 30 }; } },

  // --- text panel -------------------------------------------------------------
  { path: "panel.enabled", change: (c) => { c.panel.enabled = true; } },
  { path: "panel.color", setup: panelOn, change: (c) => { c.panel.color = "#ff0000"; } },
  { path: "panel.opacity", setup: panelOn, change: (c) => { c.panel.opacity = 80; } },
  { path: "panel.padding", setup: panelOn, change: (c) => { c.panel.padding = 8; } },
  { path: "panel.radius", setup: panelOn, change: (c) => { c.panel.radius = 40; } },

  // --- buttons ------------------------------------------------------------------
  { path: "buttons.gap", change: (c) => { c.buttons.gap = 30; } },
  { path: "buttons.align", change: (c) => { c.buttons.align = "center"; } },
  ...buttonSweeps("primary"),
  ...buttonSweeps("secondary"),

  // --- motion ---------------------------------------------------------------------
  { path: "animation.type", change: (c) => { c.animation.type = "slide_up"; } },
  { path: "animation.duration", change: (c) => { c.animation.duration = 1800; } },
  { path: "animation.delay", change: (c) => { c.animation.delay = 400; } },

  // --- sale toolkit (styles; the words and links are markup) -----------------------
  { path: "promo.badge.style", change: (c) => { c.promo.badge.style = "outline"; } },
  { path: "promo.badge.background", change: (c) => { c.promo.badge.background = "#00ff00"; } },
  { path: "promo.badge.color", change: (c) => { c.promo.badge.color = "#00ff00"; } },

  // --- photo look & motion ----------------------------------------------------------
  { path: "background.filter", change: (c) => { c.background.filter = "mono"; } },
  { path: "background.kenBurns", change: (c) => { c.background.kenBurns = true; } },
  { path: "animation.stagger", change: (c) => { c.animation.stagger = true; } },

  // --- where it shows ------------------------------------------------------------------
  { path: "visibility.devices.desktop", change: (c) => { c.visibility.devices.desktop = false; } },
  { path: "visibility.devices.tablet", change: (c) => { c.visibility.devices.tablet = false; } },
  { path: "visibility.devices.mobile", change: (c) => { c.visibility.devices.mobile = false; } }
];

/** One value per per-device setting, each different from the default, applied to every device. */
const deviceChanges: Record<string, unknown> = {
  height: { preset: "compact", custom: 680 },
  contentPosition: "bottom_right",
  textAlign: "center",
  contentMaxWidth: 480,
  paddingX: 16,
  paddingY: 16,
  contentGap: 44,
  imageFocal: { x: 10, y: 90 },
  imageZoom: 150,
  headingSize: 40,
  descriptionSize: 26,
  buttonsLayout: "stacked",
  buttonsFullWidth: true,
  showEyebrow: false,
  showHighlight: false,
  showDescription: false,
  showPrimaryButton: false,
  showSecondaryButton: true
};

const prepared = (setup?: Edit) => {
  const config = createDefaultConfig();
  setup?.(config);
  return config;
};

describe("every style setting changes the stylesheet", () => {
  it.each(sweeps.map((sweep) => [sweep.path, sweep] as const))("%s", (_path, sweep) => {
    const before = prepared(sweep.setup);
    const after = cloneConfig(before);
    sweep.change(after);
    expect(buildHeroCss(after)).not.toBe(buildHeroCss(before));
  });

  it("covers every per-device setting, on every device", () => {
    expect(Object.keys(deviceChanges).sort()).toEqual([...deviceValueKeys].sort());
  });

  const devices: HeroDevice[] = ["desktop", "tablet", "mobile"];
  for (const device of devices) {
    it.each(Object.entries(deviceChanges))(`${device}: %s`, (key, value) => {
      const before = createDefaultConfig();
      // Phones default to stacked, full-width buttons, so an explicit phone choice must be the opposite to show up.
      const phoneDefault: Record<string, unknown> = { buttonsLayout: "inline", buttonsFullWidth: false };
      const chosen = device === "mobile" && key in phoneDefault ? phoneDefault[key] : value;
      const after = setDeviceValue(cloneConfig(before), device, key as never, chosen as never);
      expect(buildHeroCss(after)).not.toBe(buildHeroCss(before));
    });
  }
});

describe("every setting is accounted for", () => {
  /** Changes the HTML rather than the CSS: proven in the browser sweep. */
  const markup = [
    "content.eyebrow",
    "content.heading",
    "content.highlight",
    "content.description",
    "background.images",
    "background.altText",
    "buttons.primary.label",
    "buttons.primary.link",
    "buttons.primary.icon",
    "buttons.primary.iconPosition",
    "buttons.primary.newTab",
    "buttons.secondary.label",
    "buttons.secondary.link",
    "buttons.secondary.icon",
    "buttons.secondary.iconPosition",
    "buttons.secondary.newTab",
    "advanced",
    "promo.badge.enabled",
    "promo.badge.text",
    "promo.badge.placement",
    "promo.countdown.enabled",
    "promo.countdown.style",
    "promo.countdown.endsAt",
    "promo.countdown.label",
    "promo.countdown.hideWhenEnded",
    "promo.trust",
    "promo.heroLink",
    "background.video"
  ];
  /** Read by the website or the publish step, not by the stylesheet. */
  const host = ["schemaVersion", "layout", "visibility.enabled", "schedule"];
  /** Holders of per-device overrides; their keys are swept above. */
  const layers = ["responsive.tablet", "responsive.mobile", "copy.tablet", "copy.mobile"];

  const leaves = (value: unknown, prefix: string, out: string[] = []): string[] => {
    const isBranch = value !== null && typeof value === "object" && !Array.isArray(value) && Object.keys(value as object).length > 0;
    if (!isBranch) {
      out.push(prefix);
      return out;
    }
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) leaves(entry, prefix ? `${prefix}.${key}` : key, out);
    return out;
  };

  const within = (path: string, entry: string) => path === entry || path.startsWith(`${entry}.`);
  const swept = sweeps.map((sweep) => sweep.path);

  it("has no setting that nothing proves works", () => {
    const unaccounted = leaves(createDefaultConfig(), "").filter((path) => {
      if (swept.some((entry) => within(path, entry))) return false;
      if ([...markup, ...host, ...layers].some((entry) => within(path, entry))) return false;
      if (path.startsWith("responsive.base.") && (deviceValueKeys as readonly string[]).includes(path.split(".")[2]!)) return false;
      return true;
    });
    expect(unaccounted, `Not covered by the control sweep: ${unaccounted.join(", ")}`).toEqual([]);
  });

  it("only lists settings that exist", () => {
    const real = new Set(leaves(createDefaultConfig(), ""));
    const exists = (entry: string) => [...real].some((path) => within(path, entry));
    const missing = [...swept, ...markup, ...host, ...layers].filter((entry) => !exists(entry));
    expect(missing).toEqual([]);
  });
});
