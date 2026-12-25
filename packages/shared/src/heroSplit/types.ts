import type { Cascade } from "../heroCore/cascade";
import type {
  HeroButton,
  HeroFocalPoint,
  HeroEyebrowStyle,
  HeroFontFamily,
  HeroHeadingTag,
  HeroHeightSetting,
  HeroHighlightStyle,
  HeroImage,
  HeroPhotoFilter,
  HeroTextAlign
} from "../heroCore/types";
import type { HeroPromoParts } from "../heroCore/promo";
import type { HeroCopyOverrides } from "../heroCore/words";

/**
 * Split hero — the versioned configuration model.
 *
 * A split is a **row of 2 or 3 panels**. Each panel is a Photo or Words (video,
 * product and more kinds join later without changing this shape). One plain JSON
 * document describes the whole hero: it is what the admin edits, what the API
 * stores (a draft and, separately, the published copy) and what the storefront
 * renders. `normalizeSplitConfig` is the only way raw data becomes a
 * `SplitConfig`, and `SplitHero` is the only thing that turns one into markup.
 *
 * Responsive behaviour is a cascade, not three copies: the row and every panel
 * keep their per-device values as `{ base, tablet, mobile }`, where `base` is
 * desktop and the other two hold only what the merchant changed for that device.
 */

export const SPLIT_SCHEMA_VERSION = 2;

export const SPLIT_MIN_PANELS = 2;
export const SPLIT_MAX_PANELS = 3;

export type SplitArrangement = "side_by_side" | "stacked";

/** How the row's width is shared between its panels. `equal` is the only choice for three panels. */
export type SplitRatio = "50_50" | "60_40" | "40_60" | "70_30" | "30_70" | "33_67" | "67_33" | "equal";

/** When panels stack (usually on a phone): whether the photo or the words come first. */
export type SplitStackOrder = "photo_first" | "words_first";

export type SplitVerticalPosition = "top" | "middle" | "bottom";

/** What the whole row can do differently per device. */
export type SplitRowValues = {
  arrangement: SplitArrangement;
  ratio: SplitRatio;
  /** The row's height side by side; the photo's height when stacked. */
  height: HeroHeightSetting;
  stackOrder: SplitStackOrder;
};

export type SplitPhotoValues = {
  focal: HeroFocalPoint;
  /** Percent; 100 = no zoom. */
  zoom: number;
};

export type SplitWordsValues = {
  align: HeroTextAlign;
  position: SplitVerticalPosition;
  paddingX: number;
  paddingY: number;
  contentMaxWidth: number;
  /** Pixels between the heading, description and buttons. */
  contentGap: number;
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

export type SplitPhotoPanel = {
  /** Stable name used to point at this panel (`photo`, `photo-2`). Letters, digits and `-` only. */
  id: string;
  kind: "photo";
  images: { desktop: HeroImage | null; tablet: HeroImage | null; mobile: HeroImage | null };
  altText: string;
  fit: "cover" | "contain";
  fallbackColor: string;
  /** Corner radius in pixels. */
  radius: number;
  /** How the photo is treated: a colour look and an optional slow zoom. */
  look: { filter: HeroPhotoFilter; kenBurns: boolean };
  responsive: Cascade<SplitPhotoValues>;
};

export type SplitWordsPanel = {
  id: string;
  kind: "words";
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
  };
  /** Sale toolkit: a badge, a live countdown and a reassurance row. */
  promo: HeroPromoParts;
  buttons: {
    primary: HeroButton;
    secondary: HeroButton;
    gap: number;
    align: "auto" | "left" | "center" | "right";
  };
  background: { color: string };
  radius: number;
  responsive: Cascade<SplitWordsValues>;
  copy: HeroCopyOverrides;
};

export type SplitPanel = SplitPhotoPanel | SplitWordsPanel;

export type SplitConfig = {
  schemaVersion: number;
  layout: "split";
  /** In visual order on a wide screen. Two or three panels. */
  panels: SplitPanel[];
  row: {
    frame: {
      width: "full" | "contained" | "custom";
      customWidth: number;
      marginTop: number;
      marginBottom: number;
    };
    /** Pixels between panels. */
    gap: number;
    responsive: Cascade<SplitRowValues>;
  };
  advanced: {
    anchorId: string;
    className: string;
    headingTag: HeroHeadingTag;
    ariaLabel: string;
  };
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
};
