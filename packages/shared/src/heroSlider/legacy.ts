import { emptyLink } from "../heroCore/links";
import { createDefaultSliderConfig, createSliderSlide } from "./defaults";
import { normalizeSliderConfig } from "./normalize";
import { SLIDER_MAX_SLIDES, type SliderConfig } from "./types";

/** The classic flat fields a slider used to live in. */
export type LegacySliderFields = {
  slides?: Array<{
    title?: string;
    subtitle?: string;
    desktopImage?: string;
    mobileImage?: string;
    imageAlt?: string;
    primaryButtonLink?: string;
    isActive?: boolean;
    sortOrder?: number;
  }>;
  autoSlide?: boolean;
  slideDuration?: number;
  isEnabled?: boolean;
  deviceVisibility?: Array<"desktop" | "tablet" | "mobile">;
  alwaysShow?: boolean;
  startDate?: string | null;
  endDate?: string | null;
};

/** Starts the new builder from the classic slides: their images, alt text and link. Words on slides are not carried over (the new slider is picture-only). */
export const configFromLegacySlider = (legacy: LegacySliderFields): SliderConfig => {
  const config = createDefaultSliderConfig();
  const source = [...(legacy.slides ?? [])].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)).filter((slide) => slide.desktopImage).slice(0, SLIDER_MAX_SLIDES);

  if (source.length) {
    config.slides = source.map((slide, index) => {
      const next = createSliderSlide(`slide-${index + 1}`);
      next.images.desktop = { url: slide.desktopImage ?? "", width: 0, height: 0 };
      if (slide.mobileImage) next.images.mobile = { url: slide.mobileImage, width: 0, height: 0 };
      next.altText = slide.imageAlt ?? "";
      const link = slide.primaryButtonLink?.trim();
      next.link = link ? { type: "custom", value: link, label: link } : emptyLink();
      next.active = slide.isActive !== false;
      return next;
    });
  }
  if (typeof legacy.autoSlide === "boolean") config.autoplay.enabled = legacy.autoSlide;
  if (legacy.slideDuration) config.autoplay.seconds = Math.min(20, Math.max(2, Math.round(legacy.slideDuration / 1000)));
  if (legacy.isEnabled === false) config.visibility.enabled = false;
  if (legacy.deviceVisibility?.length) {
    config.visibility.devices = {
      desktop: legacy.deviceVisibility.includes("desktop"),
      tablet: legacy.deviceVisibility.includes("tablet"),
      mobile: legacy.deviceVisibility.includes("mobile")
    };
  }
  config.schedule = {
    alwaysShow: legacy.alwaysShow !== false,
    startDate: legacy.startDate?.slice(0, 10) || null,
    endDate: legacy.endDate?.slice(0, 10) || null
  };
  return normalizeSliderConfig(config);
};
