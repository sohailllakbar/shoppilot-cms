import { publishableBannerSchema, resolveLinkHref, type BannerConfigInput } from "../validations/heroBanner.validation.js";
import { createLayoutEngine } from "./heroLayoutDraft.service.js";

/**
 * Draft / publish for the Full Banner layout.
 *
 * The flow itself (separate draft and published copies, revision checks, the
 * schedule in the store's time zone) is the shared engine in
 * heroLayoutDraft.service.ts. This file says only what is specific to the
 * banner: where it lives on the hero document, what a config must satisfy to go
 * live, and how it maps onto the classic flat fields.
 */

/**
 * Mirrors the banner into the classic Full Banner fields, so a merchant who
 * switches layouts later finds the images and link waiting. The classic form
 * names the click destination "primary button link".
 */
const legacyMirror = (config: BannerConfigInput) => ({
  heroStyle: "designed_banner" as const,
  isEnabled: config.visibility.enabled,
  deviceVisibility: (["desktop", "tablet", "mobile"] as const).filter((device) => config.visibility.devices[device]),
  bannerImage: config.images.desktop?.url ?? "",
  mobileBannerImage: config.images.mobile?.url ?? "",
  desktopImageWidth: config.images.desktop?.width ?? 0,
  desktopImageHeight: config.images.desktop?.height ?? 0,
  mobileImageWidth: config.images.mobile?.width ?? 0,
  imageAlt: config.altText,
  primaryButtonLink: resolveLinkHref(config.link.type, config.link.value) ?? "",
  primaryButtonTarget: config.newTab ? ("new_tab" as const) : ("same_tab" as const)
});

const engine = createLayoutEngine<BannerConfigInput>({
  field: "banner",
  heroStyle: "designed_banner",
  publishable: publishableBannerSchema,
  mirror: legacyMirror
});

export const bannerState = engine.stateOf;
export const getBanner = engine.getState;
export const saveBannerDraft = engine.saveDraft;
export const discardBannerDraft = engine.discardDraft;
export const publishBanner = engine.publish;
export const listBannerVersions = engine.listVersions;
export const restoreBannerVersion = engine.restoreVersion;
