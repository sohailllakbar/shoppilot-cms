import type { BannerHover, BannerShape } from "./types";

export const bannerShapes = ["natural", "wide", "ultra_wide", "classic", "portrait", "square"] as const satisfies readonly BannerShape[];
export const bannerHovers = ["none", "zoom"] as const satisfies readonly BannerHover[];

/** CSS `aspect-ratio` for each fixed shape; `natural` has none (the image decides). */
export const bannerShapeRatio: Record<Exclude<BannerShape, "natural">, string> = {
  wide: "16 / 7",
  ultra_wide: "3 / 1",
  classic: "4 / 3",
  portrait: "4 / 5",
  square: "1 / 1"
};

export const bannerShapeLabels: Record<BannerShape, string> = {
  natural: "Whole banner (never cropped)",
  wide: "Wide (16 : 7)",
  ultra_wide: "Extra wide (3 : 1)",
  classic: "Classic (4 : 3)",
  portrait: "Tall (4 : 5)",
  square: "Square (1 : 1)"
};

export const bannerHoverLabels: Record<BannerHover, string> = {
  none: "No effect",
  zoom: "Gentle zoom on hover"
};

/** The size to make each artwork, shown to the merchant as a plain recommendation. */
export const bannerRecommendedSize = {
  desktop: { width: 1920, height: 800 },
  tablet: { width: 1400, height: 800 },
  mobile: { width: 900, height: 1200 }
} as const;
