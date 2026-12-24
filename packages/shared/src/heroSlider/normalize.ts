import { hrefForLink } from "../heroCore/links";
import { asRecord, isRecord, readNumber, readAnchorId, readBoolean, readClassName, readDate, readEnum, readImage, readInt, readLink, readString } from "../heroCore/read";
import { createDefaultSliderConfig, createSliderSlide } from "./defaults";
import { sliderIndicators, sliderShapes, sliderTransitions } from "./options";
import { SLIDER_MAX_SLIDES, SLIDER_SCHEMA_VERSION, type SliderConfig, type SliderSlide } from "./types";

const readSlide = (value: unknown, index: number): SliderSlide => {
  const raw = asRecord(value);
  const images = asRecord(raw.images);
  const base = createSliderSlide(`slide-${index + 1}`);
  return {
    id: readString(raw.id, 40, base.id).replace(/[^A-Za-z0-9_-]/g, "") || base.id,
    images: { desktop: readImage(images.desktop), tablet: readImage(images.tablet), mobile: readImage(images.mobile) },
    altText: readString(raw.altText, 300, ""),
    link: readLink(raw.link, base.link),
    newTab: readBoolean(raw.newTab, false),
    active: readBoolean(raw.active, true),
    startDate: readDate(raw.startDate),
    endDate: readDate(raw.endDate)
  };
};

/** Lenient: never throws, falls back to defaults, so the storefront always draws something. */
export const normalizeSliderConfig = (input: unknown): SliderConfig => {
  const defaults = createDefaultSliderConfig();
  const raw = asRecord(input);
  const autoplay = asRecord(raw.autoplay);
  const controls = asRecord(raw.controls);
  const frame = asRecord(raw.frame);
  const sizing = asRecord(raw.sizing);
  const focal = asRecord(raw.focal);
  const advanced = asRecord(raw.advanced);
  const visibility = asRecord(raw.visibility);
  const devices = asRecord(visibility.devices);
  const schedule = asRecord(raw.schedule);

  const seen = new Set<string>();
  const slides = (Array.isArray(raw.slides) ? raw.slides : []).slice(0, SLIDER_MAX_SLIDES).map(readSlide).map((slide, index) => {
    // Ids must be unique; repair a duplicate rather than reject the whole slider.
    const id = seen.has(slide.id) ? `slide-${index + 1}-${seen.size}` : slide.id;
    seen.add(id);
    return { ...slide, id };
  });

  const shape = (value: unknown, fallback: SliderConfig["sizing"]["desktop"]) => ({ shape: readEnum(asRecord(value).shape, sliderShapes, fallback.shape) });

  return {
    schemaVersion: SLIDER_SCHEMA_VERSION,
    layout: "slider",
    slides: slides.length ? slides : defaults.slides,
    autoplay: { enabled: readBoolean(autoplay.enabled, defaults.autoplay.enabled), seconds: readInt(autoplay.seconds, 2, 20, defaults.autoplay.seconds) },
    transition: readEnum(raw.transition, sliderTransitions, defaults.transition),
    speed: Math.round(readNumber(raw.speed, 0.2, 2, defaults.speed) * 10) / 10,
    controls: { arrows: readBoolean(controls.arrows, true), dots: readBoolean(controls.dots, true), indicator: readEnum(controls.indicator, sliderIndicators, "dots") },
    frame: {
      width: readEnum(frame.width, ["full", "contained"] as const, defaults.frame.width),
      radius: readInt(frame.radius, 0, 48, 0),
      marginTop: readInt(frame.marginTop, 0, 200, 0),
      marginBottom: readInt(frame.marginBottom, 0, 200, 0)
    },
    sizing: { desktop: shape(sizing.desktop, defaults.sizing.desktop), tablet: shape(sizing.tablet, defaults.sizing.tablet), mobile: shape(sizing.mobile, defaults.sizing.mobile) },
    focal: { x: readInt(focal.x, 0, 100, 50), y: readInt(focal.y, 0, 100, 50) },
    advanced: { anchorId: readAnchorId(advanced.anchorId), className: readClassName(advanced.className), ariaLabel: readString(advanced.ariaLabel, 120, "") },
    visibility: {
      enabled: readBoolean(visibility.enabled, true),
      devices: { desktop: readBoolean(devices.desktop, true), tablet: readBoolean(devices.tablet, true), mobile: readBoolean(devices.mobile, true) }
    },
    schedule: { alwaysShow: readBoolean(schedule.alwaysShow, true), startDate: readDate(schedule.startDate), endDate: readDate(schedule.endDate) }
  };
};

export const looksLikeSliderConfig = (value: unknown): boolean => isRecord(value) && value.layout === "slider";

/** Is the slide inside its own date window on `today` (`YYYY-MM-DD`, the store's calendar day)? */
export const slideInWindow = (slide: Pick<SliderSlide, "startDate" | "endDate">, today: string): boolean =>
  (!slide.startDate || today >= slide.startDate) && (!slide.endDate || today <= slide.endDate);

/** Slides that visitors can actually see. Pass `today` to also apply each slide's own dates (the server does this for the public site). */
export const shownSlides = (config: SliderConfig, today?: string): SliderSlide[] =>
  config.slides.filter((slide) => slide.active && slide.images.desktop && (!today || slideInWindow(slide, today)));

export const sliderPublishProblems = (config: SliderConfig): string[] => {
  const problems: string[] = [];
  const active = config.slides.filter((slide) => slide.active);
  if (!active.length) problems.push("Turn on at least one slide.");
  else if (active.some((slide) => !slide.images.desktop)) problems.push("Every slide that is on needs a banner image.");
  config.slides.forEach((slide, index) => {
    if (slide.link.type !== "none" && !hrefForLink(slide.link)) problems.push(`Slide ${index + 1}: the link needs a valid destination.`);
    if (slide.startDate && slide.endDate && slide.endDate < slide.startDate) problems.push(`Slide ${index + 1}: the end date can't be before the start date.`);
  });
  if (!config.schedule.alwaysShow) {
    if (!config.schedule.startDate || !config.schedule.endDate) problems.push("Choose both a start and an end date for the schedule.");
    else if (config.schedule.endDate < config.schedule.startDate) problems.push("The end date can't be before the start date.");
  }
  const { devices } = config.visibility;
  if (config.visibility.enabled && !devices.desktop && !devices.tablet && !devices.mobile) problems.push("Show the slider on at least one device.");
  return problems;
};
