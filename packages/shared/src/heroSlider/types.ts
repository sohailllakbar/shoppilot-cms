import type { HeroDevice, HeroImage, HeroLink } from "../heroCore/types";

/**
 * Banner Slider: several finished, designed banners that take turns. Each
 * slide is a picture (with its own tablet / phone artwork and link); the
 * slider adds swiping, arrows, dots and a gentle, pausable autoplay.
 */

export const SLIDER_SCHEMA_VERSION = 1;
export const SLIDER_MAX_SLIDES = 8;

/** Every slide is shown in the same shape so the page never jumps between slides. */
export type SliderShape = "standard" | "wide" | "ultra_wide" | "classic" | "portrait" | "square";

export type SliderTransition = "slide" | "fade" | "zoom";
export type SliderIndicator = "dots" | "progress" | "numbers";

export type SliderSlide = {
  id: string;
  images: { desktop: HeroImage | null; tablet: HeroImage | null; mobile: HeroImage | null };
  altText: string;
  link: HeroLink;
  newTab: boolean;
  /** An inactive slide is kept but not shown. */
  active: boolean;
  /** Show this slide only from / until these days (`YYYY-MM-DD`, store time zone). Either may be empty. */
  startDate: string | null;
  endDate: string | null;
};

export type SliderConfig = {
  schemaVersion: number;
  layout: "slider";
  slides: SliderSlide[];
  autoplay: {
    enabled: boolean;
    /** Seconds each slide stays. */
    seconds: number;
  };
  /** How one slide gives way to the next: slide sideways, cross-fade, or fade with a slow cinematic zoom. */
  transition: SliderTransition;
  /** Seconds the change takes. */
  speed: number;
  controls: { arrows: boolean; dots: boolean; indicator: SliderIndicator };
  frame: { width: "full" | "contained"; radius: number; marginTop: number; marginBottom: number };
  sizing: Record<HeroDevice, { shape: SliderShape }>;
  focal: { x: number; y: number };
  advanced: { anchorId: string; className: string; ariaLabel: string };
  visibility: { enabled: boolean; devices: { desktop: boolean; tablet: boolean; mobile: boolean } };
  schedule: { alwaysShow: boolean; startDate: string | null; endDate: string | null };
};
