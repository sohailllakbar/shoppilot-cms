import {
  publishableConfigSchema,
  resolveLinkHref,
  type HeroConfigInput
} from "../validations/heroTextOverImage.validation.js";
import { createLayoutEngine } from "./heroLayoutDraft.service.js";

/**
 * Draft / publish for the Text Over Image layout.
 *
 * The flow itself (separate draft and published copies, revision checks, the
 * schedule in the store's time zone) is the shared engine in
 * heroLayoutDraft.service.ts. This file says only what is specific to this
 * layout: where it lives on the hero document, what a config must satisfy to go
 * live, and how it maps onto the classic flat fields.
 */

/**
 * Copies the compatible parts of the hero into the classic flat fields, so a
 * merchant who switches layouts later finds their headline, copy, photos and
 * button text waiting rather than blank.
 */
const legacyMirror = (config: HeroConfigInput) => {
  const { desktop, tablet, mobile } = config.background.images;
  const base = config.responsive.base;
  const primary = config.buttons.primary;
  const secondary = config.buttons.secondary;

  return {
    heroStyle: "background_image" as const,
    isEnabled: config.visibility.enabled,
    deviceVisibility: (["desktop", "tablet", "mobile"] as const).filter((device) => config.visibility.devices[device]),
    headingTag: config.advanced.headingTag === "h1" ? ("h1" as const) : ("h2" as const),
    eyebrowText: config.content.eyebrow,
    title: config.content.heading,
    highlightedText: config.content.highlight,
    subtitle: config.content.description,
    textColor: config.typography.headingColor,
    textPosition: base.contentPosition,
    textAlign: base.textAlign,
    desktopImage: desktop?.url ?? "",
    desktopImageWidth: desktop?.width ?? 0,
    desktopImageHeight: desktop?.height ?? 0,
    tabletImage: tablet?.url ?? "",
    mobileImage: mobile?.url ?? "",
    mobileImageWidth: mobile?.width ?? 0,
    mobileImageHeight: mobile?.height ?? 0,
    imageAlt: config.background.altText,
    showPrimaryButton: base.showPrimaryButton,
    primaryButtonText: primary.label,
    primaryButtonLink: resolveLinkHref(primary.link.type, primary.link.value) ?? "/products",
    primaryButtonTarget: primary.newTab ? ("new_tab" as const) : ("same_tab" as const),
    showSecondaryButton: base.showSecondaryButton,
    secondaryButtonText: secondary.label,
    secondaryButtonLink: resolveLinkHref(secondary.link.type, secondary.link.value) ?? "/collections",
    secondaryButtonTarget: secondary.newTab ? ("new_tab" as const) : ("same_tab" as const)
  };
};

const engine = createLayoutEngine<HeroConfigInput>({
  field: "textOverImage",
  heroStyle: "background_image",
  publishable: publishableConfigSchema,
  mirror: legacyMirror
});

export const textOverImageAsLive = engine.asLive;
export const textOverImageState = engine.stateOf;
export const getTextOverImage = engine.getState;
export const saveTextOverImageDraft = engine.saveDraft;
export const discardTextOverImageDraft = engine.discardDraft;
export const publishTextOverImage = engine.publish;
export const listTextOverImageVersions = engine.listVersions;
export const restoreTextOverImageVersion = engine.restoreVersion;
