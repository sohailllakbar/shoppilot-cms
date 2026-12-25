import { hrefForLink } from "../heroCore/links";
import { asRecord, isRecord, readAnchorId, readBoolean, readClassName, readDate, readEnum, readImage, readInt, readLink, readString } from "../heroCore/read";
import { createDefaultBannerConfig } from "./defaults";
import { bannerHovers, bannerShapes } from "./options";
import { BANNER_SCHEMA_VERSION, type BannerConfig, type BannerSizing } from "./types";

/**
 * The single door raw data walks through on its way to a `BannerConfig`: lenient
 * (it never throws, wrong values fall back to defaults) because the storefront
 * must always draw something. The API validates strictly on the way in.
 */

const readSizing = (value: unknown, fallback: BannerSizing): BannerSizing => ({
  shape: readEnum(asRecord(value).shape, bannerShapes, fallback.shape)
});

export const normalizeBannerConfig = (input: unknown): BannerConfig => {
  const defaults = createDefaultBannerConfig();
  const raw = asRecord(input);
  const images = asRecord(raw.images);
  const frame = asRecord(raw.frame);
  const sizing = asRecord(raw.sizing);
  const focal = asRecord(raw.focal);
  const advanced = asRecord(raw.advanced);
  const visibility = asRecord(raw.visibility);
  const devices = asRecord(visibility.devices);
  const schedule = asRecord(raw.schedule);

  return {
    schemaVersion: BANNER_SCHEMA_VERSION,
    layout: "banner",
    images: { desktop: readImage(images.desktop), tablet: readImage(images.tablet), mobile: readImage(images.mobile) },
    altText: readString(raw.altText, 300, defaults.altText),
    link: readLink(raw.link, defaults.link),
    newTab: readBoolean(raw.newTab, defaults.newTab),
    frame: {
      width: readEnum(frame.width, ["full", "contained"] as const, defaults.frame.width),
      radius: readInt(frame.radius, 0, 48, defaults.frame.radius),
      marginTop: readInt(frame.marginTop, 0, 200, defaults.frame.marginTop),
      marginBottom: readInt(frame.marginBottom, 0, 200, defaults.frame.marginBottom)
    },
    sizing: {
      desktop: readSizing(sizing.desktop, defaults.sizing.desktop),
      tablet: readSizing(sizing.tablet, defaults.sizing.tablet),
      mobile: readSizing(sizing.mobile, defaults.sizing.mobile)
    },
    focal: { x: readInt(focal.x, 0, 100, defaults.focal.x), y: readInt(focal.y, 0, 100, defaults.focal.y) },
    hover: readEnum(raw.hover, bannerHovers, defaults.hover),
    advanced: {
      anchorId: readAnchorId(advanced.anchorId),
      className: readClassName(advanced.className),
      ariaLabel: readString(advanced.ariaLabel, 120, defaults.advanced.ariaLabel)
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
    }
  };
};

/** True when a stored value is shaped like a banner config at all. */
export const looksLikeBannerConfig = (value: unknown): boolean => isRecord(value) && value.layout === "banner";

/** Everything wrong with the config that would stop it being published, in plain English. */
export const bannerPublishProblems = (config: BannerConfig): string[] => {
  const problems: string[] = [];

  if (!config.images.desktop) problems.push("Add your banner image.");
  if (config.link.type !== "none" && !hrefForLink(config.link)) problems.push("The banner link needs a valid destination.");

  if (!config.schedule.alwaysShow) {
    if (!config.schedule.startDate || !config.schedule.endDate) problems.push("Choose both a start and an end date for the schedule.");
    else if (config.schedule.endDate < config.schedule.startDate) problems.push("The end date can't be before the start date.");
  }

  const { devices } = config.visibility;
  if (config.visibility.enabled && !devices.desktop && !devices.tablet && !devices.mobile) {
    problems.push("Show the banner on at least one device.");
  }

  return problems;
};
