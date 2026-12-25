/**
 * Text Over Image hero — the versioned configuration model.
 *
 * One plain JSON document describes the whole hero. It is what the admin
 * editor edits, what the API stores (as a draft and, separately, as the
 * published copy), and what the storefront renders. There is deliberately no
 * second representation: `normalizeConfig` is the only way raw data becomes a
 * `TextOverImageConfig`, and `TextOverImageHero` is the only thing that turns
 * one into markup.
 *
 * Responsive behaviour is a cascade, not three copies. `responsive.base` holds
 * the desktop values; `tablet` and `mobile` hold only the keys the merchant
 * explicitly changed for that device. A device with no override inherits
 * (mobile inherits tablet, which inherits desktop) — see `resolveDeviceValues`.
 *
 * The parts every hero style shares (devices, links, buttons, overlays, the
 * words per device) live in `heroCore/types` and are re-exported here, so
 * existing imports keep working.
 */

import type {
  HeroAnimationType,
  HeroButton,
  HeroCopy,
  HeroEyebrowStyle,
  HeroFocalPoint,
  HeroFontFamily,
  HeroHeadingTag,
  HeroHeightSetting,
  HeroHighlightStyle,
  HeroImage,
  HeroLink,
  HeroOverlay,
  HeroPhotoFilter,
  HeroPosition,
  HeroTextAlign,
  HeroTextShadow
} from "../heroCore/types";

export type {
  HeroAnimationType,
  HeroButton,
  HeroButtonHover,
  HeroButtonIcon,
  HeroButtonSize,
  HeroButtonVariant,
  HeroCopy,
  HeroCopyKey,
  HeroDevice,
  HeroEyebrowStyle,
  HeroFocalPoint,
  HeroFontFamily,
  HeroHeadingTag,
  HeroHeightPreset,
  HeroHeightSetting,
  HeroHighlightStyle,
  HeroImage,
  HeroLink,
  HeroLinkType,
  HeroOverlay,
  HeroOverlayPreset,
  HeroOverlayStop,
  HeroOverlayType,
  HeroPhotoFilter,
  HeroPosition,
  HeroTextAlign,
  HeroTextShadow
} from "../heroCore/types";

/**
 * 2 added `copy` (different words per device) and `showHighlight`. Both are
 * optional additions: a version 1 config reads back unchanged and simply gets
 * their defaults.
 */
export type HeroBadgePlacement = "above_label" | "top_left" | "top_right";
export type HeroBadgeStyle = "solid" | "outline";
export type HeroCountdownStyle = "boxes" | "inline";

/** The sale toolkit: a badge, a countdown, a row of reassurances and a link on the whole hero. */
export type HeroPromo = {
  badge: {
    enabled: boolean;
    text: string;
    style: HeroBadgeStyle;
    background: string;
    color: string;
    placement: HeroBadgePlacement;
  };
  countdown: {
    enabled: boolean;
    /** UTC instant (ISO 8601, `Z`), or null until the merchant picks one. */
    endsAt: string | null;
    label: string;
    style: HeroCountdownStyle;
    hideWhenEnded: boolean;
  };
  trust: { enabled: boolean; items: string[] };
  /** Makes the whole hero clickable. */
  heroLink: HeroLink;
};

export const TEXT_OVER_IMAGE_SCHEMA_VERSION = 2;

/**
 * Everything a merchant can set differently per device. Desktop values live in
 * `responsive.base`; the other two devices store only what they override.
 */
export type HeroDeviceValues = {
  height: HeroHeightSetting;
  contentPosition: HeroPosition;
  textAlign: HeroTextAlign;
  /** Pixels. */
  contentMaxWidth: number;
  paddingX: number;
  paddingY: number;
  /** Pixels between the heading, description and buttons. */
  contentGap: number;
  imageFocal: HeroFocalPoint;
  /** Percent; 100 = no zoom. */
  imageZoom: number;
  headingSize: number;
  descriptionSize: number;
  buttonsLayout: "inline" | "stacked";
  buttonsFullWidth: boolean;
  showEyebrow: boolean;
  showHighlight: boolean;
  showDescription: boolean;
  showPrimaryButton: boolean;
  showSecondaryButton: boolean;
};

export type TextOverImageConfig = {
  schemaVersion: number;
  layout: "text_over_image";
  content: {
    eyebrow: string;
    heading: string;
    highlight: string;
    highlightPlacement: "inline" | "newline";
    description: string;
  };
  typography: {
    fontFamily: HeroFontFamily;
    headingWeight: number;
    headingLineHeight: number;
    /** em × 1000, so the editor can use whole numbers (-20 = -0.02em). */
    headingLetterSpacing: number;
    headingColor: string;
    descriptionColor: string;
    eyebrowSize: number;
    eyebrowColor: string;
    eyebrowUppercase: boolean;
    highlightColor: string;
    headingUppercase: boolean;
    headingItalic: boolean;
    highlightStyle: HeroHighlightStyle;
    eyebrowStyle: HeroEyebrowStyle;
    textShadow: HeroTextShadow;
  };
  background: {
    images: { desktop: HeroImage | null; tablet: HeroImage | null; mobile: HeroImage | null };
    altText: string;
    fit: "cover" | "contain" | "original";
    fallbackColor: string;
    filter: HeroPhotoFilter;
    /** Slow, continuous zoom on the photo. */
    kenBurns: boolean;
    /** An optional silent, looping video that plays over the photo (the photo shows first, and for anyone who can't or shouldn't play video). */
    video: HeroVideo | null;
  };
  frame: {
    width: "full" | "contained" | "custom";
    customWidth: number;
    marginTop: number;
    marginBottom: number;
    radius: number;
    contentOffsetX: number;
    contentOffsetY: number;
  };
  overlay: HeroOverlay;
  panel: {
    enabled: boolean;
    color: string;
    opacity: number;
    padding: number;
    radius: number;
  };
  buttons: {
    primary: HeroButton;
    secondary: HeroButton;
    gap: number;
    align: "auto" | "left" | "center" | "right";
  };
  animation: {
    type: HeroAnimationType;
    /** Milliseconds. */
    duration: number;
    delay: number;
    /** Heading, text and buttons arrive one after another instead of together. */
    stagger: boolean;
  };
  advanced: {
    anchorId: string;
    className: string;
    headingTag: HeroHeadingTag;
    ariaLabel: string;
  };
  promo: HeroPromo;
  visibility: {
    enabled: boolean;
    devices: { desktop: boolean; tablet: boolean; mobile: boolean };
  };
  schedule: {
    alwaysShow: boolean;
    /** `YYYY-MM-DD` in the store's own timezone. */
    startDate: string | null;
    endDate: string | null;
  };
  responsive: {
    base: HeroDeviceValues;
    tablet: Partial<HeroDeviceValues>;
    mobile: Partial<HeroDeviceValues>;
  };
  copy: {
    tablet: Partial<HeroCopy>;
    mobile: Partial<HeroCopy>;
  };
};

export type HeroVideo = {
  /** An https link to an .mp4 / .webm file (or a Cloudinary video). */
  url: string;
  /** On phones: play the video, or keep to the photo (saves mobile data). */
  mobile: "video" | "photo";
};
