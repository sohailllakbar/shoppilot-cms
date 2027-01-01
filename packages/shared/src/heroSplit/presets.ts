import type { HeroButton } from "../heroCore/types";
import { cloneSplitConfig } from "./defaults";
import type { SplitConfig, SplitPhotoPanel, SplitRatio, SplitWordsPanel } from "./types";
import { say } from "../words";

/**
 * Ready-made looks for a split. Each one is a different *composition* (which side
 * the photo is on, how wide it is, whether the panels are rounded cards or a
 * seamless block) as well as its own type and colours, so choosing one changes
 * how the hero feels, not just its paint.
 *
 * A style changes only the look. The merchant's words, links, photos, countdown
 * time and schedule are left exactly as they were.
 */

export type SplitStylePreset = {
  id: string;
  label: string;
  description: string;
  /** Swatch colours for the gallery card: [words panel, accent]. */
  swatch: [string, string];
  apply: (draft: SplitConfig) => void;
};

type Look = {
  background: string;
  heading: string;
  description: string;
  accent: string;
  font: SplitWordsPanel["typography"]["fontFamily"];
  weight: number;
  headingSize: number;
  lineHeight?: number;
  letterSpacing?: number;
  uppercase?: boolean;
  italic?: boolean;
  highlightStyle: SplitWordsPanel["typography"]["highlightStyle"];
  eyebrowStyle: SplitWordsPanel["typography"]["eyebrowStyle"];
  /** Which side the photo sits on. */
  photo: "left" | "right";
  ratio: SplitRatio;
  /** Panel corner radius and the gap between panels (rounded "cards" vs one seamless block). */
  radius: number;
  gap: number;
  primary: { background: string; color: string; radius: number };
  secondary: { color: string; radius: number } | null;
  align?: "left" | "center";
};

const solid = (button: HeroButton, background: string, color: string, radius: number) => {
  button.variant = "solid";
  button.background = background;
  button.color = color;
  button.borderColor = background;
  button.borderWidth = 0;
  button.radius = radius;
};

const outline = (button: HeroButton, color: string, radius: number) => {
  button.variant = "outline";
  button.background = "transparent";
  button.color = color;
  button.borderColor = color;
  button.borderWidth = 2;
  button.radius = radius;
};

const paint = (draft: SplitConfig, look: Look) => {
  const photos = draft.panels.filter((panel): panel is SplitPhotoPanel => panel.kind === "photo");
  const words = draft.panels.filter((panel): panel is SplitWordsPanel => panel.kind === "words");

  // Two panels: put the photo on the chosen side. (Three panels keep the order the merchant built.)
  if (draft.panels.length === 2 && photos[0] && words[0]) {
    draft.panels = look.photo === "left" ? [photos[0], words[0]] : [words[0], photos[0]];
  }

  draft.row.gap = look.gap;
  draft.row.responsive.base.ratio = draft.panels.length === 2 ? look.ratio : "equal";
  delete draft.row.responsive.tablet.ratio;
  delete draft.row.responsive.mobile.ratio;

  for (const photo of photos) photo.radius = look.radius;

  for (const panel of words) {
    panel.radius = look.radius;
    panel.background.color = look.background;
    const t = panel.typography;
    t.fontFamily = look.font;
    t.headingWeight = look.weight;
    t.headingLineHeight = look.lineHeight ?? 1.08;
    t.headingLetterSpacing = look.letterSpacing ?? -10;
    t.headingColor = look.heading;
    t.descriptionColor = look.description;
    t.eyebrowColor = look.accent;
    t.highlightColor = look.accent;
    t.headingUppercase = look.uppercase ?? false;
    t.headingItalic = look.italic ?? false;
    t.highlightStyle = look.highlightStyle;
    t.eyebrowStyle = look.eyebrowStyle;
    panel.responsive.base.headingSize = look.headingSize;
    panel.responsive.base.align = look.align ?? "left";
    solid(panel.buttons.primary, look.primary.background, look.primary.color, look.primary.radius);
    if (look.secondary) outline(panel.buttons.secondary, look.secondary.color, look.secondary.radius);
    // Sale-style promo pieces take the accent so they match the look.
    panel.promo.badge.background = look.accent;
    panel.promo.badge.color = look.background;
  }
};

const style = (id: string, label: string, description: string, swatch: [string, string], look: Look, extra?: (draft: SplitConfig) => void): SplitStylePreset => ({
  id,
  get label() { return say(label); },
  get description() { return say(description); },
  swatch,
  apply: (draft) => {
    paint(draft, look);
    extra?.(draft);
  }
});

export const splitStylePresets: SplitStylePreset[] = [
  style("editorial_ivory", "Editorial ivory", "Warm paper, a classic serif and a seamless photo. Quietly luxurious.", ["#f5efe6", "#8a6a43"], {
    background: "#f5efe6", heading: "#1c1917", description: "#57534e", accent: "#8a6a43",
    font: "playfair", weight: 600, headingSize: 52, highlightStyle: "italic", eyebrowStyle: "plain",
    photo: "left", ratio: "50_50", radius: 0, gap: 0,
    primary: { background: "#1c1917", color: "#ffffff", radius: 999 }, secondary: { color: "#1c1917", radius: 999 }
  }),
  style("blush_boutique", "Blush boutique", "Soft rose cards with an elegant italic serif. Made for women's boutiques.", ["#f6e4e1", "#b4566b"], {
    background: "#f6e4e1", heading: "#4a2c2a", description: "#6b4a47", accent: "#b4566b",
    font: "cormorant", weight: 600, headingSize: 62, lineHeight: 1.02, letterSpacing: -5, italic: true, highlightStyle: "underline", eyebrowStyle: "pill",
    photo: "right", ratio: "40_60", radius: 28, gap: 16,
    primary: { background: "#b4566b", color: "#ffffff", radius: 999 }, secondary: { color: "#b4566b", radius: 999 }
  }),
  style("midnight_luxe", "Midnight luxe", "Near-black with gold type. For jewellery, perfume and evening wear.", ["#0c0c0e", "#c9a96e"], {
    background: "#0c0c0e", heading: "#f5f0e8", description: "#c9c2b6", accent: "#c9a96e",
    font: "bodoni", weight: 500, headingSize: 56, lineHeight: 1.05, letterSpacing: 0, highlightStyle: "italic", eyebrowStyle: "outline",
    photo: "left", ratio: "60_40", radius: 0, gap: 0,
    primary: { background: "#c9a96e", color: "#0c0c0e", radius: 2 }, secondary: { color: "#f5f0e8", radius: 2 }
  }),
  style("streetwear_bold", "Streetwear bold", "Black, neon and loud capitals. Sneakers, hoodies, drops.", ["#111111", "#c6ff3d"], {
    background: "#111111", heading: "#ffffff", description: "#d4d4d8", accent: "#c6ff3d",
    font: "montserrat", weight: 800, headingSize: 58, lineHeight: 1, letterSpacing: -20, uppercase: true, highlightStyle: "marker", eyebrowStyle: "pill",
    photo: "right", ratio: "50_50", radius: 0, gap: 0,
    primary: { background: "#c6ff3d", color: "#111111", radius: 0 }, secondary: { color: "#ffffff", radius: 0 }
  }),
  style("sale_spotlight", "Sale spotlight", "Bold red with a SALE badge, a countdown and trust points already on.", ["#b91c1c", "#ffffff"], {
    background: "#b91c1c", heading: "#ffffff", description: "#fee2e2", accent: "#ffffff",
    font: "montserrat", weight: 800, headingSize: 54, lineHeight: 1.02, letterSpacing: -15, uppercase: true, highlightStyle: "marker", eyebrowStyle: "pill",
    photo: "left", ratio: "50_50", radius: 0, gap: 0,
    primary: { background: "#ffffff", color: "#b91c1c", radius: 999 }, secondary: { color: "#ffffff", radius: 999 }
  }, (draft) => {
    for (const panel of draft.panels) {
      if (panel.kind !== "words") continue;
      panel.promo.badge.enabled = true;
      panel.promo.badge.style = "solid";
      panel.promo.countdown.enabled = true;
      panel.promo.trust.enabled = true;
    }
  }),
  style("minimal_clean", "Minimal clean", "White, airy and understated. Lets the photography lead.", ["#ffffff", "#111111"], {
    background: "#ffffff", heading: "#111111", description: "#525252", accent: "#737373",
    font: "inter", weight: 600, headingSize: 44, lineHeight: 1.1, letterSpacing: -25, highlightStyle: "color", eyebrowStyle: "plain",
    photo: "left", ratio: "60_40", radius: 0, gap: 0,
    primary: { background: "#111111", color: "#ffffff", radius: 0 }, secondary: null
  }, (draft) => {
    for (const panel of draft.panels) if (panel.kind === "words") panel.responsive.base.showSecondaryButton = false;
  }),
  style("sage_natural", "Sage natural", "Soft green rounded cards. Linen, organic and everyday wear.", ["#e6ebe1", "#4d7c5b"], {
    background: "#e6ebe1", heading: "#1f3326", description: "#475a4c", accent: "#4d7c5b",
    font: "dm_sans", weight: 700, headingSize: 50, lineHeight: 1.08, letterSpacing: -20, highlightStyle: "underline", eyebrowStyle: "pill",
    photo: "left", ratio: "50_50", radius: 24, gap: 14,
    primary: { background: "#1f3326", color: "#ffffff", radius: 14 }, secondary: { color: "#1f3326", radius: 14 }
  }),
  style("centered_statement", "Centred statement", "Centre-aligned words in a wide panel beside a tall photo.", ["#efe9e1", "#1c1917"], {
    background: "#efe9e1", heading: "#1c1917", description: "#44403c", accent: "#1c1917",
    font: "cormorant", weight: 600, headingSize: 64, lineHeight: 1, letterSpacing: -5, highlightStyle: "italic", eyebrowStyle: "outline",
    photo: "right", ratio: "60_40", radius: 0, gap: 0,
    primary: { background: "#1c1917", color: "#efe9e1", radius: 0 }, secondary: { color: "#1c1917", radius: 0 }, align: "center"
  })
];

/** Applies a style to a copy of the config and returns it; the original is untouched. */
export const applySplitStyle = (config: SplitConfig, id: string): SplitConfig => {
  const preset = splitStylePresets.find((item) => item.id === id);
  const draft = cloneSplitConfig(config);
  preset?.apply(draft);
  return draft;
};
