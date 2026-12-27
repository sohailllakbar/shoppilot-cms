import { cloneConfig, createDefaultConfig } from "./defaults";
import { applyOverlayPreset } from "./overlay";
import type { TextOverImageConfig } from "./types";

/**
 * One-click looks. A preset restyles — typography, layout, overlay, buttons,
 * motion — and never touches what the merchant wrote or uploaded: copy,
 * photos, link destinations, visibility and schedule all survive. Device
 * overrides are cleared, because a preset's layout would otherwise fight
 * leftovers from the previous look.
 */

export type HeroStylePreset = {
  id: string;
  name: string;
  description: string;
  apply: (config: TextOverImageConfig) => TextOverImageConfig;
};

const restyle = (config: TextOverImageConfig, change: (draft: TextOverImageConfig) => void): TextOverImageConfig => {
  const fresh = createDefaultConfig();
  const draft = cloneConfig(config);

  // Reset every style-bearing section to the defaults, then layer the preset
  // on top, keeping only the merchant's own material.
  draft.typography = fresh.typography;
  draft.frame = fresh.frame;
  draft.panel = fresh.panel;
  draft.animation = fresh.animation;
  draft.overlay = fresh.overlay;
  draft.buttons = {
    ...fresh.buttons,
    primary: { ...fresh.buttons.primary, label: config.buttons.primary.label, link: config.buttons.primary.link, newTab: config.buttons.primary.newTab },
    secondary: { ...fresh.buttons.secondary, label: config.buttons.secondary.label, link: config.buttons.secondary.link, newTab: config.buttons.secondary.newTab }
  };
  draft.background = { ...config.background, fit: "cover", filter: fresh.background.filter, kenBurns: fresh.background.kenBurns };
  draft.responsive = {
    base: {
      ...fresh.responsive.base,
      imageFocal: config.responsive.base.imageFocal,
      showEyebrow: config.responsive.base.showEyebrow,
      showHighlight: config.responsive.base.showHighlight,
      showDescription: config.responsive.base.showDescription,
      showPrimaryButton: config.responsive.base.showPrimaryButton,
      showSecondaryButton: config.responsive.base.showSecondaryButton
    },
    tablet: {},
    mobile: {}
  };

  change(draft);
  return draft;
};

export const heroStylePresets: HeroStylePreset[] = [
  {
    id: "editorial",
    name: "Editorial",
    description: "Left-aligned headline over a soft side gradient.",
    apply: (config) => restyle(config, () => undefined)
  },
  {
    id: "centered",
    name: "Centered statement",
    description: "Centered text on an evenly darkened photo.",
    apply: (config) =>
      restyle(config, (draft) => {
        draft.overlay = applyOverlayPreset("balanced");
        draft.responsive.base.contentPosition = "center";
        draft.responsive.base.textAlign = "center";
        draft.responsive.base.contentMaxWidth = 760;
        draft.responsive.base.headingSize = 72;
        draft.typography.headingWeight = 600;
        draft.typography.headingLetterSpacing = -20;
        draft.animation.type = "slide_up";
      })
  },
  {
    id: "bottom_banner",
    name: "Bottom banner",
    description: "Big type anchored to the bottom, photo stays clear.",
    apply: (config) =>
      restyle(config, (draft) => {
        draft.overlay = applyOverlayPreset("bottom_gradient");
        draft.responsive.base.contentPosition = "bottom_left";
        draft.responsive.base.height = { preset: "screen", custom: 680 };
        draft.responsive.base.headingSize = 84;
        draft.responsive.base.contentMaxWidth = 820;
        draft.typography.headingWeight = 800;
        draft.typography.headingLineHeight = 1;
        draft.typography.headingLetterSpacing = -25;
      })
  },
  {
    id: "boutique",
    name: "Boutique",
    description: "Serif headline in a soft, glass-dark text panel.",
    apply: (config) =>
      restyle(config, (draft) => {
        draft.typography.fontFamily = "serif";
        draft.typography.headingWeight = 500;
        draft.typography.headingLetterSpacing = 0;
        draft.typography.eyebrowSize = 12;
        draft.overlay = applyOverlayPreset("light");
        draft.panel = { enabled: true, color: "#000000", opacity: 38, padding: 44, radius: 6 };
        draft.responsive.base.contentPosition = "center";
        draft.responsive.base.textAlign = "center";
        draft.responsive.base.contentMaxWidth = 640;
        draft.responsive.base.headingSize = 56;
        draft.buttons.primary.radius = 2;
        draft.buttons.secondary.radius = 2;
        draft.buttons.primary.icon = "none";
      })
  },
  {
    id: "clean_light",
    name: "Clean light",
    description: "Dark type on a lightened photo with a dark button.",
    apply: (config) =>
      restyle(config, (draft) => {
        draft.overlay = { ...applyOverlayPreset("light"), preset: "custom", color: "#ffffff", opacity: 45 };
        draft.typography.headingColor = "#111827";
        draft.typography.descriptionColor = "#1f2937";
        draft.typography.eyebrowColor = "#111827";
        draft.typography.highlightColor = "#9a3412";
        draft.buttons.primary = { ...draft.buttons.primary, background: "#111827", color: "#ffffff", borderColor: "#111827" };
        draft.buttons.secondary = { ...draft.buttons.secondary, color: "#111827", borderColor: "#111827" };
      })
  },
  {
    id: "luxury_editorial",
    name: "Luxury editorial",
    description: "Refined italic serif, left-aligned, soft side gradient.",
    apply: (config) =>
      restyle(config, (draft) => {
        draft.typography.fontFamily = "cormorant";
        draft.typography.headingWeight = 500;
        draft.typography.headingItalic = true;
        draft.typography.headingLetterSpacing = 0;
        draft.typography.highlightStyle = "underline";
        draft.typography.eyebrowStyle = "outline";
        draft.typography.eyebrowSize = 12;
        draft.overlay = applyOverlayPreset("left_gradient");
        draft.responsive.base.contentPosition = "center_left";
        draft.responsive.base.headingSize = 76;
        draft.responsive.base.contentMaxWidth = 620;
        draft.buttons.primary.radius = 0;
        draft.buttons.secondary.radius = 0;
        draft.buttons.primary.icon = "none";
      })
  },
  {
    id: "minimal_launch",
    name: "Minimal collection launch",
    description: "Quiet, wide-spaced capitals low on the photo. Lots of air.",
    apply: (config) =>
      restyle(config, (draft) => {
        draft.typography.fontFamily = "inter";
        draft.typography.headingWeight = 300;
        draft.typography.headingUppercase = true;
        draft.typography.headingLetterSpacing = 60;
        draft.typography.eyebrowSize = 11;
        draft.overlay = applyOverlayPreset("bottom_gradient");
        draft.responsive.base.contentPosition = "bottom_left";
        draft.responsive.base.headingSize = 44;
        draft.responsive.base.contentMaxWidth = 560;
        draft.responsive.base.height = { preset: "large", custom: 680 };
        draft.buttons.primary.radius = 0;
        draft.buttons.secondary.radius = 0;
        draft.buttons.primary.icon = "arrow_right";
      })
  },
  {
    id: "streetwear",
    name: "Streetwear campaign",
    description: "Heavy uppercase type, marker highlight, full-screen.",
    apply: (config) =>
      restyle(config, (draft) => {
        draft.typography.fontFamily = "montserrat";
        draft.typography.headingWeight = 900;
        draft.typography.headingUppercase = true;
        draft.typography.headingLineHeight = 0.95;
        draft.typography.headingLetterSpacing = -20;
        draft.typography.highlightStyle = "marker";
        draft.typography.highlightColor = "#facc15";
        draft.typography.eyebrowStyle = "pill";
        draft.overlay = applyOverlayPreset("strong");
        draft.responsive.base.contentPosition = "bottom_left";
        draft.responsive.base.height = { preset: "screen", custom: 680 };
        draft.responsive.base.headingSize = 96;
        draft.responsive.base.contentMaxWidth = 900;
        draft.buttons.primary.radius = 0;
        draft.buttons.secondary.radius = 0;
        draft.animation.type = "slide_up";
      })
  },
  {
    id: "seasonal_sale",
    name: "Seasonal sale",
    description: "Bold centered offer with a highlighted number and a pill label.",
    apply: (config) =>
      restyle(config, (draft) => {
        draft.typography.fontFamily = "montserrat";
        draft.typography.headingWeight = 800;
        draft.typography.headingUppercase = true;
        draft.typography.headingLetterSpacing = -10;
        draft.typography.highlightStyle = "marker";
        draft.typography.highlightColor = "#f43f5e";
        draft.typography.eyebrowStyle = "pill";
        draft.overlay = applyOverlayPreset("balanced");
        draft.responsive.base.contentPosition = "center";
        draft.responsive.base.textAlign = "center";
        draft.responsive.base.headingSize = 80;
        draft.responsive.base.contentMaxWidth = 780;
        draft.buttons.primary.size = "lg";
        draft.animation.type = "zoom";
      })
  },
  {
    id: "high_fashion",
    name: "Tall and elegant",
    description: "A tall, thin heading in the middle, on a glass panel.",
    apply: (config) =>
      restyle(config, (draft) => {
        draft.typography.fontFamily = "bodoni";
        draft.typography.headingWeight = 500;
        draft.typography.headingItalic = true;
        draft.typography.headingLetterSpacing = 0;
        draft.typography.highlightStyle = "italic";
        draft.typography.eyebrowSize = 11;
        draft.overlay = applyOverlayPreset("light");
        draft.panel = { enabled: true, color: "#000000", opacity: 30, padding: 48, radius: 0 };
        draft.responsive.base.contentPosition = "center";
        draft.responsive.base.textAlign = "center";
        draft.responsive.base.headingSize = 64;
        draft.responsive.base.contentMaxWidth = 680;
        draft.buttons.primary.radius = 0;
        draft.buttons.secondary.radius = 0;
        draft.buttons.primary.icon = "none";
      })
  },
  {
    id: "new_arrivals",
    name: "New arrivals",
    description: "Friendly modern sans with an outlined label, left aligned.",
    apply: (config) =>
      restyle(config, (draft) => {
        draft.typography.fontFamily = "dm_sans";
        draft.typography.headingWeight = 700;
        draft.typography.highlightStyle = "underline";
        draft.typography.eyebrowStyle = "outline";
        draft.overlay = applyOverlayPreset("left_gradient");
        draft.responsive.base.contentPosition = "center_left";
        draft.responsive.base.headingSize = 68;
        draft.responsive.base.contentMaxWidth = 640;
        draft.buttons.primary.radius = 999;
        draft.buttons.secondary.radius = 999;
        draft.animation.type = "fade";
      })
  },
  {
    id: "type_statement",
    name: "Typography statement",
    description: "One huge serif line, centered. Let the words lead.",
    apply: (config) =>
      restyle(config, (draft) => {
        draft.typography.fontFamily = "playfair";
        draft.typography.headingWeight = 700;
        draft.typography.headingLineHeight = 1;
        draft.typography.headingLetterSpacing = -20;
        draft.typography.highlightStyle = "italic";
        draft.overlay = applyOverlayPreset("strong");
        draft.responsive.base.contentPosition = "center";
        draft.responsive.base.textAlign = "center";
        draft.responsive.base.headingSize = 120;
        draft.responsive.base.contentMaxWidth = 1000;
        draft.responsive.base.height = { preset: "screen", custom: 680 };
        draft.animation.type = "fade";
      })
  }
];

/**
 * A saved look: everything a style-preset would set, captured from a hero the
 * merchant already tuned. It carries no words, photos, link destinations,
 * visibility or schedule — applying it never touches the merchant's content.
 */
export type HeroLook = Pick<TextOverImageConfig, "typography" | "frame" | "panel" | "animation" | "overlay"> & {
  background: { fit: TextOverImageConfig["background"]["fit"]; filter: TextOverImageConfig["background"]["filter"]; kenBurns: boolean };
  buttonStyles: { primary: Omit<TextOverImageConfig["buttons"]["primary"], "label" | "link" | "newTab">; secondary: Omit<TextOverImageConfig["buttons"]["secondary"], "label" | "link" | "newTab">; gap: number; align: TextOverImageConfig["buttons"]["align"] };
  promoStyle: { badge: Omit<TextOverImageConfig["promo"]["badge"], "enabled" | "text">; countdownStyle: TextOverImageConfig["promo"]["countdown"]["style"] };
  base: Omit<TextOverImageConfig["responsive"]["base"], "imageFocal" | "showEyebrow" | "showHighlight" | "showDescription" | "showPrimaryButton" | "showSecondaryButton">;
};

export const extractLook = (config: TextOverImageConfig): HeroLook => {
  const copy = cloneConfig(config);
  const { primary, secondary } = copy.buttons;
  const { label: _pl, link: _pk, newTab: _pn, ...primaryStyle } = primary;
  const { label: _sl, link: _sk, newTab: _sn, ...secondaryStyle } = secondary;
  const { enabled: _be, text: _bt, ...badgeStyle } = copy.promo.badge;
  const { imageFocal: _f, showEyebrow: _a, showHighlight: _b, showDescription: _c, showPrimaryButton: _d, showSecondaryButton: _e, ...base } = copy.responsive.base;
  return {
    typography: copy.typography,
    frame: copy.frame,
    panel: copy.panel,
    animation: copy.animation,
    overlay: copy.overlay,
    background: { fit: copy.background.fit, filter: copy.background.filter, kenBurns: copy.background.kenBurns },
    buttonStyles: { primary: primaryStyle, secondary: secondaryStyle, gap: copy.buttons.gap, align: copy.buttons.align },
    promoStyle: { badge: badgeStyle, countdownStyle: copy.promo.countdown.style },
    base
  };
};

export const applyLook = (config: TextOverImageConfig, look: HeroLook): TextOverImageConfig =>
  restyle(config, (draft) => {
    const saved = JSON.parse(JSON.stringify(look)) as HeroLook;
    draft.typography = saved.typography;
    draft.frame = saved.frame;
    draft.panel = saved.panel;
    draft.animation = saved.animation;
    draft.overlay = saved.overlay;
    draft.background = { ...draft.background, ...saved.background };
    draft.buttons.primary = { ...draft.buttons.primary, ...saved.buttonStyles.primary };
    draft.buttons.secondary = { ...draft.buttons.secondary, ...saved.buttonStyles.secondary };
    draft.buttons.gap = saved.buttonStyles.gap;
    draft.buttons.align = saved.buttonStyles.align;
    draft.promo.badge = { ...draft.promo.badge, ...saved.promoStyle.badge };
    draft.promo.countdown.style = saved.promoStyle.countdownStyle;
    draft.responsive.base = { ...draft.responsive.base, ...saved.base };
  });
