import { emptyLink } from "../heroCore/links";
import { createDefaultBannerConfig } from "./defaults";
import { normalizeBannerConfig } from "./normalize";
import type { BannerConfig } from "./types";

/** The classic flat fields a Full Banner used to live in. */
export type LegacyBannerFields = {
  bannerImage?: string;
  mobileBannerImage?: string;
  desktopImageWidth?: number;
  desktopImageHeight?: number;
  mobileImageWidth?: number;
  mobileImageHeight?: number;
  imageAlt?: string;
  primaryButtonLink?: string;
  primaryButtonTarget?: "same_tab" | "new_tab";
  isEnabled?: boolean;
  deviceVisibility?: Array<"desktop" | "tablet" | "mobile">;
  alwaysShow?: boolean;
  startDate?: string | null;
  endDate?: string | null;
};

/**
 * Starts the new builder from what the classic Full Banner already holds: the
 * banner and phone images, alt text and click link. The classic form always
 * cropped to one ratio; the new one starts on "whole banner" so nothing the
 * merchant designed is lost.
 */
export const configFromLegacyBanner = (legacy: LegacyBannerFields): BannerConfig => {
  const config = createDefaultBannerConfig();

  if (legacy.bannerImage) {
    config.images.desktop = { url: legacy.bannerImage, width: legacy.desktopImageWidth ?? 0, height: legacy.desktopImageHeight ?? 0 };
  }
  if (legacy.mobileBannerImage) {
    config.images.mobile = { url: legacy.mobileBannerImage, width: legacy.mobileImageWidth ?? 0, height: legacy.mobileImageHeight ?? 0 };
  }
  config.altText = legacy.imageAlt ?? "";

  const link = legacy.primaryButtonLink?.trim();
  config.link = link ? { type: "custom", value: link, label: link } : emptyLink();
  config.newTab = legacy.primaryButtonTarget === "new_tab";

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

  return normalizeBannerConfig(config);
};
