import type {
  HeroAnimationType,
  HeroButtonHover,
  HeroButtonIcon,
  HeroButtonSize,
  HeroButtonVariant,
  HeroDevice,
  HeroEyebrowStyle,
  HeroFontFamily,
  HeroHighlightStyle,
  HeroPhotoFilter,
  HeroHeadingTag,
  HeroHeightPreset,
  HeroLinkType,
  HeroOverlayPreset,
  HeroOverlayType,
  HeroPosition,
  HeroTextAlign,
  HeroTextShadow
} from "./types";

export const heroDevices: readonly HeroDevice[] = ["desktop", "tablet", "mobile"];

export const heroPositions: readonly HeroPosition[] = [
  "top_left",
  "top_center",
  "top_right",
  "center_left",
  "center",
  "center_right",
  "bottom_left",
  "bottom_center",
  "bottom_right"
];

export const heroTextAligns: readonly HeroTextAlign[] = ["left", "center", "right"];
export const heroHeightPresets: readonly HeroHeightPreset[] = ["compact", "medium", "large", "screen", "image", "custom"];
export const heroLinkTypes: readonly HeroLinkType[] = ["none", "page", "product", "collection", "category", "custom", "anchor"];
export const heroButtonVariants: readonly HeroButtonVariant[] = ["solid", "outline", "text"];
export const heroButtonSizes: readonly HeroButtonSize[] = ["sm", "md", "lg"];
export const heroButtonHovers: readonly HeroButtonHover[] = ["lift", "darken", "fill", "none"];
export const heroButtonIcons: readonly HeroButtonIcon[] = [
  "none",
  "arrow_right",
  "arrow_up_right",
  "bag",
  "cart",
  "heart",
  "play",
  "sparkle"
];
export const heroOverlayPresets: readonly HeroOverlayPreset[] = [
  "none",
  "light",
  "balanced",
  "strong",
  "left_gradient",
  "bottom_gradient",
  "custom"
];
export const heroOverlayTypes: readonly HeroOverlayType[] = ["solid", "linear", "radial"];
export const heroAnimationTypes: readonly HeroAnimationType[] = ["none", "fade", "slide_up", "zoom"];
export const heroFontFamilies: readonly HeroFontFamily[] = [
  "theme",
  "serif",
  "sans",
  "playfair",
  "cormorant",
  "bodoni",
  "inter",
  "montserrat",
  "dm_sans"
];

/** Merchant-facing names, in the order the font picker shows them. */
export const heroFontLabels: Record<HeroFontFamily, string> = {
  theme: "Website font",
  serif: "Elegant serif (system)",
  sans: "Clean sans (system)",
  playfair: "Playfair Display — editorial serif",
  cormorant: "Cormorant Garamond — luxury serif",
  bodoni: "Bodoni Moda — tall and elegant",
  inter: "Inter — modern sans",
  montserrat: "Montserrat — bold sans",
  dm_sans: "DM Sans — soft sans"
};
export const heroHighlightStyles: readonly HeroHighlightStyle[] = ["color", "underline", "marker", "italic"];
export const heroEyebrowStyles: readonly HeroEyebrowStyle[] = ["plain", "pill", "outline"];
export const heroPhotoFilters: readonly HeroPhotoFilter[] = ["none", "mono", "warm", "cool", "faded", "vivid"];
export const heroPhotoFilterLabels: Record<HeroPhotoFilter, string> = {
  none: "Original",
  mono: "Black & white",
  warm: "Warm",
  cool: "Cool",
  faded: "Faded film",
  vivid: "Vivid"
};
export const heroPhotoFilterCss: Record<HeroPhotoFilter, string> = {
  none: "none",
  mono: "grayscale(1) contrast(1.05)",
  warm: "sepia(.28) saturate(1.15) brightness(1.02)",
  cool: "saturate(.9) hue-rotate(-12deg) brightness(1.02)",
  faded: "contrast(.88) saturate(.8) brightness(1.08)",
  vivid: "saturate(1.35) contrast(1.08)"
};
export const heroTextShadows: readonly HeroTextShadow[] = ["none", "soft", "strong"];
export const heroHeadingTags: readonly HeroHeadingTag[] = ["h1", "h2", "h3"];

/**
 * Breakpoints, in container pixels. They match the storefront's existing
 * Tailwind bands (`sm` = 640, `lg` = 1024) so the new hero changes shape at
 * exactly the widths the rest of the site does.
 */
export const heroBreakpoints = {
  /** A container narrower than this is "mobile". */
  mobileBelow: 640,
  /** A container narrower than this (and not mobile) is "tablet". */
  tabletBelow: 1024
} as const;

/** The virtual viewport each device is previewed at in the editor. */
export const heroPreviewViewport: Record<HeroDevice, { width: number; height: number }> = {
  desktop: { width: 1440, height: 900 },
  tablet: { width: 820, height: 1100 },
  mobile: { width: 390, height: 780 }
};

/** Pixel heights for the named presets, per device. */
export const heroPresetHeights: Record<HeroDevice, Record<"compact" | "medium" | "large", number>> = {
  desktop: { compact: 480, medium: 600, large: 720 },
  tablet: { compact: 380, medium: 480, large: 580 },
  mobile: { compact: 320, medium: 420, large: 520 }
};

/** Smallest a "Full screen" hero is allowed to get, however short the window. */
export const heroScreenMinHeight: Record<HeroDevice, number> = { desktop: 520, tablet: 480, mobile: 460 };

export const heroFontStacks: Record<HeroFontFamily, string> = {
  theme: "inherit",
  serif: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
  sans: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  playfair: '"Playfair Display Variable", ui-serif, Georgia, serif',
  cormorant: '"Cormorant Garamond Variable", ui-serif, Georgia, serif',
  bodoni: '"Bodoni Moda Variable", ui-serif, Georgia, serif',
  inter: '"Inter Variable", ui-sans-serif, system-ui, sans-serif',
  montserrat: '"Montserrat Variable", ui-sans-serif, system-ui, sans-serif',
  dm_sans: '"DM Sans Variable", ui-sans-serif, system-ui, sans-serif'
};

/** The heading's font and weight. "Website font" follows the look of the store, which can ask for thinner letters. */
export const heroHeadingFont = (family: HeroFontFamily, weight: number) =>
  family === "theme" ? `font-family:var(--font-heading,inherit);font-weight:min(${weight},var(--hero-weight-limit,1000));` : `font-weight:${weight};`;

export const heroTextShadowCss: Record<HeroTextShadow, string> = {
  none: "none",
  soft: "0 2px 14px rgba(0,0,0,0.35)",
  strong: "0 1px 3px rgba(0,0,0,0.55), 0 6px 28px rgba(0,0,0,0.5)"
};

/** Human labels the editor shows; kept here so every panel agrees. They go through say() there. */
export const heroPositionLabels: Record<HeroPosition, string> = {
  top_left: "Top left",
  top_center: "Top centre",
  top_right: "Top right",
  center_left: "Middle left",
  center: "Centre",
  center_right: "Middle right",
  bottom_left: "Bottom left",
  bottom_center: "Bottom centre",
  bottom_right: "Bottom right"
};

/** Focal point (0–100, 0–100) each cell of the 3×3 picker stands for. */
export const heroPositionFocal: Record<HeroPosition, { x: number; y: number }> = {
  top_left: { x: 0, y: 0 },
  top_center: { x: 50, y: 0 },
  top_right: { x: 100, y: 0 },
  center_left: { x: 0, y: 50 },
  center: { x: 50, y: 50 },
  center_right: { x: 100, y: 50 },
  bottom_left: { x: 0, y: 100 },
  bottom_center: { x: 50, y: 100 },
  bottom_right: { x: 100, y: 100 }
};
