import { emptyLink } from "../heroCore/links";
import { BANNER_SCHEMA_VERSION, type BannerConfig } from "./types";

export const createDefaultBannerConfig = (): BannerConfig => ({
  schemaVersion: BANNER_SCHEMA_VERSION,
  layout: "banner",
  images: { desktop: null, tablet: null, mobile: null },
  altText: "",
  link: emptyLink(),
  newTab: false,
  frame: { width: "full", radius: 0, marginTop: 0, marginBottom: 0 },
  // A designed banner should never lose its edges, so every device starts on
  // "whole banner". Choosing a fixed shape is a deliberate crop.
  sizing: { desktop: { shape: "natural" }, tablet: { shape: "natural" }, mobile: { shape: "natural" } },
  focal: { x: 50, y: 50 },
  hover: "none",
  advanced: { anchorId: "", className: "", ariaLabel: "" },
  visibility: { enabled: true, devices: { desktop: true, tablet: true, mobile: true } },
  schedule: { alwaysShow: true, startDate: null, endDate: null }
});

export const cloneBannerConfig = (config: BannerConfig): BannerConfig => JSON.parse(JSON.stringify(config)) as BannerConfig;
