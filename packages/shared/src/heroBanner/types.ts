import type { HeroDevice, HeroImage, HeroLink } from "../heroCore/types";

/**
 * Full Banner: a finished, designed image (made in Canva, Figma, Photoshop…)
 * shown edge to edge, with nothing laid over it. The merchant can give each
 * device its own artwork, because a wide banner and a phone banner are
 * different designs, and the whole banner can be a link.
 */

export const BANNER_SCHEMA_VERSION = 1;

/** `natural` keeps the file's own proportions (never cropped); the rest fill that shape. */
export type BannerShape = "natural" | "wide" | "ultra_wide" | "classic" | "portrait" | "square";

export type BannerSizing = {
  shape: BannerShape;
};

export type BannerHover = "none" | "zoom";

export type BannerConfig = {
  schemaVersion: number;
  layout: "banner";
  images: { desktop: HeroImage | null; tablet: HeroImage | null; mobile: HeroImage | null };
  /** Read out for people who can't see the banner, and used by search engines. */
  altText: string;
  /** Where the whole banner goes when clicked. `type: "none"` makes it a plain picture. */
  link: HeroLink;
  newTab: boolean;
  frame: {
    width: "full" | "contained";
    /** Rounded corners in pixels. */
    radius: number;
    marginTop: number;
    marginBottom: number;
  };
  sizing: Record<HeroDevice, BannerSizing>;
  /** Where a cropped banner stays anchored, 0–100 on each axis. */
  focal: { x: number; y: number };
  hover: BannerHover;
  advanced: {
    anchorId: string;
    className: string;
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
