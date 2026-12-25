/**
 * Building blocks every hero style shares: devices, positions, photos, links,
 * buttons, overlays and the words a merchant can write per device. A style's own
 * configuration (Text Over Image, Split, …) is assembled from these, so a link
 * means the same thing, and is validated the same way, wherever it appears.
 */

export type HeroDevice = "desktop" | "tablet" | "mobile";

export type HeroPosition =
  | "top_left"
  | "top_center"
  | "top_right"
  | "center_left"
  | "center"
  | "center_right"
  | "bottom_left"
  | "bottom_center"
  | "bottom_right";

/** `left`/`right` render as logical start/end, so they mirror in RTL layouts. */
export type HeroTextAlign = "left" | "center" | "right";

export type HeroHeightPreset = "compact" | "medium" | "large" | "screen" | "image" | "custom";

export type HeroHeightSetting = {
  preset: HeroHeightPreset;
  /** Pixels; only used when `preset` is `custom`. */
  custom: number;
};

export type HeroFocalPoint = { x: number; y: number };

export type HeroImage = {
  url: string;
  width: number;
  height: number;
};

export type HeroLinkType = "none" | "page" | "product" | "collection" | "category" | "custom" | "anchor";

export type HeroLink = {
  type: HeroLinkType;
  /**
   * What the type needs: a slug for product/collection/category/CMS page, a
   * root-relative path for a built-in page (`/contact`), a full URL for
   * `custom`, an element id for `anchor`.
   */
  value: string;
  /** Display name for the editor only ("Silk Midi Dress"); never rendered. */
  label: string;
};

export type HeroButtonVariant = "solid" | "outline" | "text";
export type HeroButtonSize = "sm" | "md" | "lg";
export type HeroButtonHover = "lift" | "darken" | "fill" | "none";
export type HeroButtonIcon = "none" | "arrow_right" | "arrow_up_right" | "bag" | "cart" | "heart" | "play" | "sparkle";

export type HeroButton = {
  label: string;
  link: HeroLink;
  variant: HeroButtonVariant;
  size: HeroButtonSize;
  background: string;
  color: string;
  borderColor: string;
  borderWidth: number;
  radius: number;
  icon: HeroButtonIcon;
  iconPosition: "left" | "right";
  hover: HeroButtonHover;
  newTab: boolean;
};

export type HeroOverlayPreset = "none" | "light" | "balanced" | "strong" | "left_gradient" | "bottom_gradient" | "custom";
export type HeroOverlayType = "solid" | "linear" | "radial";

export type HeroOverlayStop = {
  color: string;
  /** 0–100, this stop's own opacity. */
  opacity: number;
  /** 0–100, distance along the gradient line. */
  position: number;
};

export type HeroOverlay = {
  enabled: boolean;
  preset: HeroOverlayPreset;
  type: HeroOverlayType;
  /** Solid overlays use this colour. Gradients take their colours from `stops`. */
  color: string;
  /** 0–100 overall strength; multiplies every stop for gradients. */
  opacity: number;
  /** CSS angle in degrees for linear gradients (90 = left → right). */
  angle: number;
  radialPosition: HeroPosition;
  stops: HeroOverlayStop[];
};

export type HeroAnimationType = "none" | "fade" | "slide_up" | "zoom";
export type HeroFontFamily =
  | "theme"
  | "serif"
  | "sans"
  | "playfair"
  | "cormorant"
  | "bodoni"
  | "inter"
  | "montserrat"
  | "dm_sans";
export type HeroHighlightStyle = "color" | "underline" | "marker" | "italic";
export type HeroEyebrowStyle = "plain" | "pill" | "outline";
export type HeroPhotoFilter = "none" | "mono" | "warm" | "cool" | "faded" | "vivid";
export type HeroTextShadow = "none" | "soft" | "strong";
export type HeroHeadingTag = "h1" | "h2" | "h3";

/**
 * The words a merchant may write differently for a smaller screen. The desktop
 * versions live wherever a style keeps its heading, text and button labels; only
 * what is changed for tablet or mobile is stored as an override, and an empty
 * value means "use the words from the device above".
 */
export type HeroCopy = {
  heading: string;
  highlight: string;
  description: string;
  primaryLabel: string;
  secondaryLabel: string;
};

export type HeroCopyKey = keyof HeroCopy;
