import { emptyLink } from "../heroCore/links";
import { SLIDER_SCHEMA_VERSION, type SliderConfig, type SliderSlide } from "./types";

export const createSliderSlide = (id: string): SliderSlide => ({
  id,
  images: { desktop: null, tablet: null, mobile: null },
  altText: "",
  link: emptyLink(),
  newTab: false,
  active: true,
  startDate: null,
  endDate: null
});

export const createDefaultSliderConfig = (): SliderConfig => ({
  schemaVersion: SLIDER_SCHEMA_VERSION,
  layout: "slider",
  slides: [createSliderSlide("slide-1")],
  autoplay: { enabled: true, seconds: 6 },
  transition: "slide",
  speed: 0.7,
  controls: { arrows: true, dots: true, indicator: "dots" },
  frame: { width: "full", radius: 0, marginTop: 0, marginBottom: 0 },
  // Phones get a taller frame so a phone banner is large and readable.
  sizing: { desktop: { shape: "wide" }, tablet: { shape: "wide" }, mobile: { shape: "classic" } },
  focal: { x: 50, y: 50 },
  advanced: { anchorId: "", className: "", ariaLabel: "" },
  visibility: { enabled: true, devices: { desktop: true, tablet: true, mobile: true } },
  schedule: { alwaysShow: true, startDate: null, endDate: null }
});

export const cloneSliderConfig = (config: SliderConfig): SliderConfig => JSON.parse(JSON.stringify(config)) as SliderConfig;

/** A slide id not already used in the config. */
export const nextSlideId = (config: SliderConfig): string => {
  let n = config.slides.length + 1;
  while (config.slides.some((slide) => slide.id === `slide-${n}`)) n += 1;
  return `slide-${n}`;
};
