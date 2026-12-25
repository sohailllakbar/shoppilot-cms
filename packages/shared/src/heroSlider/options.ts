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

export const sliderShapes = ["standard", "wide", "ultra_wide", "classic", "portrait", "square"] as const satisfies readonly SliderShape[];

export const sliderShapeRatio: Record<SliderShape, string> = {
  standard: "16 / 9",
  wide: "16 / 7",
  ultra_wide: "3 / 1",
  classic: "4 / 3",
  portrait: "4 / 5",
  square: "1 / 1"
};

export const sliderShapeLabels: Record<SliderShape, string> = {
  standard: "Screen (16 : 9)",
  wide: "Wide (16 : 7)",
  ultra_wide: "Extra wide (3 : 1)",
  classic: "Classic (4 : 3)",
  portrait: "Tall (4 : 5)",
  square: "Square (1 : 1)"
};

const shapeProportion = (shape: SliderShape): number => {
  const [width = 1, height = 1] = sliderShapeRatio[shape].split("/").map(Number);
  return width / height;
};

/** The shape that shows the most of a picture this size. */
export const closestSliderShape = (width: number, height: number): SliderShape => {
  const distance = (shape: SliderShape) => Math.abs(Math.log(shapeProportion(shape) / (width / height)));
  return [...sliderShapes].sort((a, b) => distance(a) - distance(b))[0] ?? "wide";
};

/** How much of a picture this shape hides, from 0 (nothing) to 1. */
export const hiddenBySliderShape = (shape: SliderShape, width: number, height: number): number => {
  if (width <= 0 || height <= 0) return 0;
  const ratio = shapeProportion(shape) / (width / height);
  return 1 - Math.min(ratio, 1 / ratio);
};

export const sliderRecommendedSize = {
  desktop: { width: 1920, height: 840 },
  tablet: { width: 1400, height: 800 },
  mobile: { width: 900, height: 1125 }
} as const;
