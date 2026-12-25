import type { SliderIndicator, SliderShape, SliderTransition } from "./types";

export const sliderTransitions = ["slide", "fade", "zoom"] as const satisfies readonly SliderTransition[];
export const sliderIndicators = ["dots", "progress", "numbers"] as const satisfies readonly SliderIndicator[];

export const sliderTransitionLabels: Record<SliderTransition, string> = {
  slide: "Slide (swipe sideways)",
  fade: "Soft fade",
  zoom: "Cinematic fade + slow zoom"
};
export const sliderIndicatorLabels: Record<SliderIndicator, string> = {
  dots: "Dots",
  progress: "Progress lines (fill while waiting)",
  numbers: "Numbers (1 / 4)"
};

export const sliderShapes = ["wide", "ultra_wide", "classic", "portrait", "square"] as const satisfies readonly SliderShape[];

export const sliderShapeRatio: Record<SliderShape, string> = {
  wide: "16 / 7",
  ultra_wide: "3 / 1",
  classic: "4 / 3",
  portrait: "4 / 5",
  square: "1 / 1"
};

export const sliderShapeLabels: Record<SliderShape, string> = {
  wide: "Wide (16 : 7)",
  ultra_wide: "Extra wide (3 : 1)",
  classic: "Classic (4 : 3)",
  portrait: "Tall (4 : 5)",
  square: "Square (1 : 1)"
};

export const sliderRecommendedSize = {
  desktop: { width: 1920, height: 840 },
  tablet: { width: 1400, height: 800 },
  mobile: { width: 900, height: 1125 }
} as const;
