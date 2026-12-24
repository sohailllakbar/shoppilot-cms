import { readColor } from "../heroCore/colors";
import {
  asRecord,
  isRecord,
  readAnchorId,
  readBoolean,
  readButton,
  readClassName,
  readDate,
  readEnum,
  readFocal,
  readHeight,
  readImage,
  readCopyOverrides,
  readInt,
  readLink,
  readMultiline,
  readNumber,
  readOverlay,
  readOverrides,
  readString,
  readValues,
  type Readers
} from "../heroCore/read";
import { createDefaultConfig, defaultDeviceValues } from "./defaults";
import { hrefForLink } from "./links";
import { heroAnimationTypes, heroEyebrowStyles, heroFontFamilies, heroHighlightStyles, heroHeadingTags, heroPhotoFilters, heroPositions, heroTextAligns, heroTextShadows } from "./options";
import { TEXT_OVER_IMAGE_SCHEMA_VERSION, type HeroDeviceValues, type HeroVideo, type TextOverImageConfig } from "./types";

/**
 * `normalizeConfig` is the single door raw data walks through — a JSON blob
 * from the API, an older saved shape, or something half-typed in the editor.
 * It never throws and never returns an invalid config: unknown keys are
 * dropped, wrong types fall back to the default, numbers are clamped, colours
 * and URLs that fail their grammar are replaced. Missing properties simply
 * take the default, which is what makes older saved heroes forward-compatible.
 *
 * It is lenient on purpose (the storefront must always render *something*).
 * The API validates strictly on the way in; this is the belt to that braces.
 * The readers it is built from are shared by every hero style (heroCore/read).
 */

/** A UTC instant like 2026-12-31T18:00:00.000Z, or null. */
const readInstant = (value: unknown): string | null => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(value)) return null;
  return Number.isNaN(Date.parse(value)) ? null : value;
};

// `legacy.ts` and older importers take these from here.
export { readNumber, readString };

/** Reads one device-value key; returns undefined when the key is absent or invalid. */
const deviceReaders: Readers<HeroDeviceValues> = {
  height: readHeight,
  contentPosition: (v, f) => readEnum(v, heroPositions, f),
  textAlign: (v, f) => readEnum(v, heroTextAligns, f),
  contentMaxWidth: (v, f) => readInt(v, 240, 1400, f),
  paddingX: (v, f) => readInt(v, 0, 240, f),
  paddingY: (v, f) => readInt(v, 0, 320, f),
  contentGap: (v, f) => readInt(v, 0, 80, f),
  imageFocal: readFocal,
  imageZoom: (v, f) => readInt(v, 100, 200, f),
  headingSize: (v, f) => readInt(v, 20, 140, f),
  descriptionSize: (v, f) => readInt(v, 12, 40, f),
  buttonsLayout: (v, f) => readEnum(v, ["inline", "stacked"] as const, f),
  buttonsFullWidth: readBoolean,
  showEyebrow: readBoolean,
  showHighlight: readBoolean,
  showDescription: readBoolean,
  showPrimaryButton: readBoolean,
  showSecondaryButton: readBoolean
};

export const deviceValueKeys = Object.keys(deviceReaders) as Array<keyof HeroDeviceValues>;

const readDeviceValues = (value: unknown, fallback: HeroDeviceValues): HeroDeviceValues => readValues(deviceReaders, value, fallback);

/**
 * Only the keys that are present *and valid on their own* survive. An invalid
 * override is dropped (so the device inherits) instead of being quietly
 * replaced with the base value and kept as a phantom "override".
 */
const readDeviceOverrides = (value: unknown): Partial<HeroDeviceValues> => readOverrides(deviceReaders, value);

/** A video must be an https link to a playable file; anything else is dropped. */
export const isVideoUrl = (value: string): boolean => /^https:\/\/[^\s]+$/i.test(value) && (/\.(mp4|webm|m4v|mov)(\?[^\s]*)?$/i.test(value) || /\/video\/upload\//i.test(value));

const readVideo = (value: unknown): HeroVideo | null => {
  const raw = asRecord(value);
  const url = readString(raw.url, 500, "").trim();
  if (!url || !isVideoUrl(url)) return null;
  return { url, mobile: readEnum(raw.mobile, ["video", "photo"] as const, "photo") };
};

export const normalizeConfig = (input: unknown): TextOverImageConfig => {
  const defaults = createDefaultConfig();
  const raw = asRecord(input);

  const content = asRecord(raw.content);
  const typography = asRecord(raw.typography);
  const promo = asRecord(raw.promo);
  const badge = asRecord(promo.badge);
  const countdown = asRecord(promo.countdown);
  const trust = asRecord(promo.trust);
  const background = asRecord(raw.background);
  const images = asRecord(background.images);
  const frame = asRecord(raw.frame);
  const panel = asRecord(raw.panel);
  const buttons = asRecord(raw.buttons);
  const animation = asRecord(raw.animation);
  const advanced = asRecord(raw.advanced);
  const visibility = asRecord(raw.visibility);
  const devices = asRecord(visibility.devices);
  const schedule = asRecord(raw.schedule);
  const responsive = asRecord(raw.responsive);
  const copy = asRecord(raw.copy);

  const base = readDeviceValues(responsive.base, defaultDeviceValues());

  return {
    schemaVersion: TEXT_OVER_IMAGE_SCHEMA_VERSION,
    layout: "text_over_image",
    content: {
      eyebrow: readString(content.eyebrow, 60, defaults.content.eyebrow),
      heading: readMultiline(content.heading, 140, defaults.content.heading, 1),
      highlight: readString(content.highlight, 60, defaults.content.highlight),
      highlightPlacement: readEnum(content.highlightPlacement, ["inline", "newline"] as const, defaults.content.highlightPlacement),
      description: readMultiline(content.description, 400, defaults.content.description, 2)
    },
    typography: {
      fontFamily: readEnum(typography.fontFamily, heroFontFamilies, defaults.typography.fontFamily),
      headingWeight: [300, 400, 500, 600, 700, 800, 900].includes(Number(typography.headingWeight))
        ? Number(typography.headingWeight)
        : defaults.typography.headingWeight,
      headingLineHeight: Math.round(readNumber(typography.headingLineHeight, 0.9, 1.6, defaults.typography.headingLineHeight) * 100) / 100,
      headingLetterSpacing: readInt(typography.headingLetterSpacing, -60, 200, defaults.typography.headingLetterSpacing),
      headingColor: readColor(typography.headingColor, defaults.typography.headingColor),
      descriptionColor: readColor(typography.descriptionColor, defaults.typography.descriptionColor),
      eyebrowSize: readInt(typography.eyebrowSize, 10, 24, defaults.typography.eyebrowSize),
      eyebrowColor: readColor(typography.eyebrowColor, defaults.typography.eyebrowColor),
      eyebrowUppercase: readBoolean(typography.eyebrowUppercase, defaults.typography.eyebrowUppercase),
      highlightColor: readColor(typography.highlightColor, defaults.typography.highlightColor),
      headingUppercase: readBoolean(typography.headingUppercase, defaults.typography.headingUppercase),
      headingItalic: readBoolean(typography.headingItalic, defaults.typography.headingItalic),
      highlightStyle: readEnum(typography.highlightStyle, heroHighlightStyles, defaults.typography.highlightStyle),
      eyebrowStyle: readEnum(typography.eyebrowStyle, heroEyebrowStyles, defaults.typography.eyebrowStyle),
      textShadow: readEnum(typography.textShadow, heroTextShadows, defaults.typography.textShadow)
    },
    background: {
      images: { desktop: readImage(images.desktop), tablet: readImage(images.tablet), mobile: readImage(images.mobile) },
      altText: readString(background.altText, 200, defaults.background.altText),
      fit: readEnum(background.fit, ["cover", "contain", "original"] as const, defaults.background.fit),
      fallbackColor: readColor(background.fallbackColor, defaults.background.fallbackColor),
      filter: readEnum(background.filter, heroPhotoFilters, defaults.background.filter),
      kenBurns: readBoolean(background.kenBurns, defaults.background.kenBurns),
      video: readVideo(background.video)
    },
    frame: {
      width: readEnum(frame.width, ["full", "contained", "custom"] as const, defaults.frame.width),
      customWidth: readInt(frame.customWidth, 320, 2400, defaults.frame.customWidth),
      marginTop: readInt(frame.marginTop, 0, 200, defaults.frame.marginTop),
      marginBottom: readInt(frame.marginBottom, 0, 200, defaults.frame.marginBottom),
      radius: readInt(frame.radius, 0, 64, defaults.frame.radius),
      contentOffsetX: readInt(frame.contentOffsetX, -120, 120, defaults.frame.contentOffsetX),
      contentOffsetY: readInt(frame.contentOffsetY, -120, 120, defaults.frame.contentOffsetY)
    },
    overlay: readOverlay(raw.overlay, defaults.overlay),
    panel: {
      enabled: readBoolean(panel.enabled, defaults.panel.enabled),
      color: readColor(panel.color, defaults.panel.color),
      opacity: readInt(panel.opacity, 0, 100, defaults.panel.opacity),
      padding: readInt(panel.padding, 0, 96, defaults.panel.padding),
      radius: readInt(panel.radius, 0, 64, defaults.panel.radius)
    },
    buttons: {
      primary: readButton(buttons.primary, defaults.buttons.primary),
      secondary: readButton(buttons.secondary, defaults.buttons.secondary),
      gap: readInt(buttons.gap, 0, 40, defaults.buttons.gap),
      align: readEnum(buttons.align, ["auto", "left", "center", "right"] as const, defaults.buttons.align)
    },
    animation: {
      type: readEnum(animation.type, heroAnimationTypes, defaults.animation.type),
      duration: readInt(animation.duration, 100, 3000, defaults.animation.duration),
      delay: readInt(animation.delay, 0, 2000, defaults.animation.delay),
      stagger: readBoolean(animation.stagger, defaults.animation.stagger)
    },
    advanced: {
      anchorId: readAnchorId(advanced.anchorId),
      className: readClassName(advanced.className),
      headingTag: readEnum(advanced.headingTag, heroHeadingTags, defaults.advanced.headingTag),
      ariaLabel: readString(advanced.ariaLabel, 120, defaults.advanced.ariaLabel)
    },
    promo: {
      badge: {
        enabled: readBoolean(badge.enabled, defaults.promo.badge.enabled),
        text: readString(badge.text, 24, defaults.promo.badge.text),
        style: readEnum(badge.style, ["solid", "outline"] as const, defaults.promo.badge.style),
        background: readColor(badge.background, defaults.promo.badge.background),
        color: readColor(badge.color, defaults.promo.badge.color),
        placement: readEnum(badge.placement, ["above_label", "top_left", "top_right"] as const, defaults.promo.badge.placement)
      },
      countdown: {
        enabled: readBoolean(countdown.enabled, defaults.promo.countdown.enabled),
        endsAt: readInstant(countdown.endsAt),
        label: readString(countdown.label, 40, defaults.promo.countdown.label),
        style: readEnum(countdown.style, ["boxes", "inline"] as const, defaults.promo.countdown.style),
        hideWhenEnded: readBoolean(countdown.hideWhenEnded, defaults.promo.countdown.hideWhenEnded)
      },
      trust: {
        enabled: readBoolean(trust.enabled, defaults.promo.trust.enabled),
        items: Array.isArray(trust.items)
          ? trust.items.map((item) => readString(item, 40, "").trim()).filter(Boolean).slice(0, 4)
          : defaults.promo.trust.items
      },
      heroLink: readLink(promo.heroLink, defaults.promo.heroLink)
    },
    visibility: {
      enabled: readBoolean(visibility.enabled, defaults.visibility.enabled),
      devices: {
        desktop: readBoolean(devices.desktop, true),
        tablet: readBoolean(devices.tablet, true),
        mobile: readBoolean(devices.mobile, true)
      }
    },
    schedule: {
      alwaysShow: readBoolean(schedule.alwaysShow, defaults.schedule.alwaysShow),
      startDate: readDate(schedule.startDate),
      endDate: readDate(schedule.endDate)
    },
    responsive: {
      base,
      tablet: readDeviceOverrides(responsive.tablet),
      mobile: readDeviceOverrides(responsive.mobile)
    },
    copy: {
      tablet: readCopyOverrides(copy.tablet),
      mobile: readCopyOverrides(copy.mobile)
    }
  };
};

/** True when a stored value is shaped like a hero config at all (used to detect legacy/empty data). */
export const looksLikeConfig = (value: unknown): boolean => isRecord(value) && value.layout === "text_over_image";

/** Everything wrong with the config that would stop it being published, in plain English. */
export const publishProblems = (config: TextOverImageConfig): string[] => {
  const problems: string[] = [];
  if (!config.content.heading.trim()) problems.push("Add a main heading.");

  const buttonChecks: Array<["primary" | "secondary", boolean]> = [
    ["primary", config.responsive.base.showPrimaryButton],
    ["secondary", config.responsive.base.showSecondaryButton]
  ];
  for (const [which, shown] of buttonChecks) {
    if (!shown) continue;
    const button = config.buttons[which];
    const name = which === "primary" ? "Main button" : "Second button";
    if (!button.label.trim()) problems.push(`${name} needs a label.`);
    if (button.link.type === "none" || !hrefForLink(button.link)) problems.push(`${name} needs a valid link.`);
  }

  if (!config.schedule.alwaysShow) {
    if (!config.schedule.startDate || !config.schedule.endDate) problems.push("Choose both a start and an end date for the schedule.");
    else if (config.schedule.endDate < config.schedule.startDate) problems.push("The end date can't be before the start date.");
  }

  const { devices } = config.visibility;
  if (config.visibility.enabled && !devices.desktop && !devices.tablet && !devices.mobile) {
    problems.push("Show the hero on at least one device.");
  }

  return problems;
};
