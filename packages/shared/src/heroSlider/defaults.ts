import { emptyLink } from "../heroCore/links";
import type { HeroDevice, HeroImage } from "../heroCore/types";
import { closestSliderShape } from "./options";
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

/**
 * Puts a picture on a slide (changes the config it is given). The first
 * picture for a device also picks the shape that fits it, so a finished design
 * is never cut off by a shape nobody chose. Later pictures leave it alone.
 */
export const setSlideImage = (config: SliderConfig, slideId: string, device: HeroDevice, image: HeroImage | null): void => {
  const slide = config.slides.find((candidate) => candidate.id === slideId);
  if (!slide) return;
  const before = slide.images[device];
  slide.images[device] = image;

  const defaults = createDefaultSliderConfig().sizing;
  const others = config.slides.some((candidate) => candidate !== slide && candidate.images[device]);
  const sized = (picture: HeroImage | null) => picture !== null && picture.width > 0 && picture.height > 0;
  if (others) return;

  if (image && sized(image) && !before && config.sizing[device].shape === defaults[device].shape) {
    const shape = closestSliderShape(image.width, image.height);
    config.sizing[device].shape = shape;
    // A tablet without its own pictures shows the computer ones, so it follows their shape.
    if (device === "desktop" && config.sizing.tablet.shape === defaults.tablet.shape && !config.slides.some((candidate) => candidate.images.tablet)) {
      config.sizing.tablet.shape = shape;
    }
  } else if (!image && before && sized(before) && config.sizing[device].shape === closestSliderShape(before.width, before.height)) {
    config.sizing[device].shape = defaults[device].shape;
  }
};
