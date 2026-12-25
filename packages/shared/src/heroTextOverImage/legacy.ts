import { readColor } from "../heroCore/colors";
import { legacyButton, legacyDescriptionSizes, legacyFocalPoints, legacyHeadingSizes } from "../heroCore/legacy";
import { cloneConfig, createDefaultConfig } from "./defaults";
import { applyOverlayPreset } from "./overlay";
import { normalizeConfig, readNumber } from "./normalize";
import type { HeroButton, HeroHeightPreset, HeroImage, HeroOverlay, HeroPosition, TextOverImageConfig } from "./types";

/**
 * The flat fields the original hero builder stored. Only the ones that map
 * onto Text Over Image are listed; everything else is ignored.
 */
export type LegacyHeroFields = {
  heroStyle?: string;
  videoUrl?: string;
  videoFallbackImage?: string;
  isEnabled?: boolean;
  contentWidth?: string;
  textPosition?: string;
  textAlign?: string;
  eyebrowText?: string;
  title?: string;
  highlightedText?: string;
  subtitle?: string;
  textColor?: string;
  headingSize?: string;
  subtitleSize?: string;
  desktopImage?: string;
  tabletImage?: string;
  mobileImage?: string;
  desktopImageWidth?: number;
  desktopImageHeight?: number;
  mobileImageWidth?: number;
  mobileImageHeight?: number;
  imageAlt?: string;
  imageFit?: string;
  imageCropMode?: string;
  imagePosition?: string;
  imageFocalPoint?: string;
  heroSize?: string;
  backgroundColor?: string;
  borderRadius?: string;
  enableOverlay?: boolean;
  overlayColor?: string;
  overlayOpacity?: number;
  enableGradient?: boolean;
  gradientDirection?: string;
  gradientStartColor?: string;
  gradientEndColor?: string;
  showPrimaryButton?: boolean;
  primaryButtonText?: string;
  primaryButtonLink?: string;
  primaryButtonStyle?: string;
  primaryButtonBackgroundColor?: string;
  primaryButtonTextColor?: string;
  primaryButtonTarget?: string;
  showSecondaryButton?: boolean;
  secondaryButtonText?: string;
  secondaryButtonLink?: string;
  secondaryButtonStyle?: string;
  secondaryButtonBackgroundColor?: string;
  secondaryButtonTextColor?: string;
  secondaryButtonTarget?: string;
  alwaysShow?: boolean;
  startDate?: string | null;
  endDate?: string | null;
  deviceVisibility?: string[];
  headingTag?: string;
  useMobileContent?: boolean;
  mobileTitle?: string;
  mobileSubtitle?: string;
  mobilePrimaryButtonText?: string;
  mobileSecondaryButtonText?: string;
};

const radii: Record<string, number> = { none: 0, small: 12, medium: 16, large: 32, rounded: 48 };
const gradientAngles: Record<string, number> = { left_to_right: 90, right_to_left: 270, top_to_bottom: 180, bottom_to_top: 0 };
const heights: Record<string, { preset: HeroHeightPreset; custom?: number }> = {
  compact: { preset: "compact" },
  standard: { preset: "large" },
  tall: { preset: "custom", custom: 780 },
  screen: { preset: "screen" },
  adapt: { preset: "image" }
};

const readImage = (url: string | undefined, width?: number, height?: number): HeroImage | null =>
  url && url.trim() ? { url: url.trim(), width: width && width > 0 ? width : 0, height: height && height > 0 ? height : 0 } : null;

const legacyOverlay = (hero: LegacyHeroFields): HeroOverlay => {
  if (hero.enableGradient) {
    const start = readColor(hero.gradientStartColor, "#000000");
    const endRaw = hero.gradientEndColor ?? "transparent";
    const end = readColor(endRaw, "#000000");
    return {
      ...applyOverlayPreset("left_gradient"),
      preset: "custom",
      angle: gradientAngles[hero.gradientDirection ?? ""] ?? 90,
      opacity: 100,
      stops: [
        { color: start, opacity: 100, position: 0 },
        { color: end === "transparent" ? start : end, opacity: endRaw === "transparent" ? 0 : 100, position: 100 }
      ]
    };
  }

  if (hero.enableOverlay === false) return applyOverlayPreset("none");

  const opacity = Math.round(readNumber(hero.overlayOpacity, 0, 100, 40));
  const color = readColor(hero.overlayColor, "#000000");
  const preset = color === "#000000" ? ({ 20: "light", 40: "balanced", 60: "strong" } as Record<number, "light" | "balanced" | "strong">)[opacity] : undefined;
  return { ...applyOverlayPreset("balanced"), preset: preset ?? "custom", color, opacity };
};

/**
 * Builds a Text Over Image config from the original flat hero fields, so a
 * merchant who already has a live hero opens the new editor looking at *their*
 * heading, photo, buttons and overlay — not a blank default. Anything the old
 * model could express but this one cannot (badge text) is dropped rather than
 * approximated. The classic "mobile content" words carry over as the phone's own
 * words.
 */
export const configFromLegacyHero = (hero: LegacyHeroFields): TextOverImageConfig => {
  const config = cloneConfig(createDefaultConfig());
  const textColor = readColor(hero.textColor, "#ffffff");
  const isVideo = hero.heroStyle === "video";

  config.content.eyebrow = hero.eyebrowText ?? config.content.eyebrow;
  config.content.heading = hero.title ?? config.content.heading;
  config.content.highlight = hero.highlightedText ?? "";
  config.content.description = hero.subtitle ?? config.content.description;

  config.typography.headingColor = textColor;
  config.typography.descriptionColor = textColor;
  config.typography.eyebrowColor = textColor;

  config.background.images = {
    desktop: readImage(hero.desktopImage, hero.desktopImageWidth, hero.desktopImageHeight) ?? (isVideo ? readImage(hero.videoFallbackImage) : null),
    tablet: readImage(hero.tabletImage),
    mobile: readImage(hero.mobileImage, hero.mobileImageWidth, hero.mobileImageHeight)
  };
  // The old video style played on phones as well.
  if (isVideo && hero.videoUrl?.trim()) config.background.video = { url: hero.videoUrl.trim(), mobile: "video" };
  config.background.altText = hero.imageAlt ?? "";
  config.background.fit = (hero.imageCropMode ?? hero.imageFit) === "contain" ? "contain" : "cover";
  config.background.fallbackColor = readColor(hero.backgroundColor, config.background.fallbackColor);

  config.frame.width = hero.contentWidth === "full_width" ? "full" : "contained";
  config.frame.radius = radii[hero.borderRadius ?? "none"] ?? 0;

  const height = heights[hero.heroSize ?? "standard"] ?? { preset: "large" as const };
  const base = config.responsive.base;
  base.height = { preset: height.preset, custom: height.custom ?? base.height.custom };
  base.contentPosition = (hero.textPosition as HeroPosition | undefined) ?? base.contentPosition;
  base.textAlign = hero.textAlign === "center" || hero.textAlign === "right" ? hero.textAlign : "left";
  base.imageFocal = legacyFocalPoints[hero.imageFocalPoint ?? hero.imagePosition ?? "center"] ?? base.imageFocal;
  base.headingSize = legacyHeadingSizes[hero.headingSize ?? "large"] ?? base.headingSize;
  base.descriptionSize = legacyDescriptionSizes[hero.subtitleSize ?? "medium"] ?? base.descriptionSize;
  base.showPrimaryButton = hero.showPrimaryButton !== false;
  base.showSecondaryButton = hero.showSecondaryButton === true;

  config.overlay = legacyOverlay(hero);

  config.buttons.primary = legacyButton(
    config.buttons.primary,
    {
      text: hero.primaryButtonText,
      link: hero.primaryButtonLink,
      style: hero.primaryButtonStyle,
      background: hero.primaryButtonBackgroundColor,
      color: hero.primaryButtonTextColor,
      target: hero.primaryButtonTarget
    },
    textColor
  );
  config.buttons.secondary = legacyButton(
    config.buttons.secondary,
    {
      text: hero.secondaryButtonText,
      link: hero.secondaryButtonLink,
      style: hero.secondaryButtonStyle,
      background: hero.secondaryButtonBackgroundColor,
      color: hero.secondaryButtonTextColor,
      target: hero.secondaryButtonTarget
    },
    textColor
  );

  if (hero.useMobileContent) {
    const phone = config.copy.mobile;
    const words = {
      heading: hero.mobileTitle,
      description: hero.mobileSubtitle,
      primaryLabel: hero.mobilePrimaryButtonText,
      secondaryLabel: hero.mobileSecondaryButtonText
    } as const;
    for (const [key, value] of Object.entries(words) as Array<[keyof typeof words, string | undefined]>) {
      if (value?.trim()) phone[key] = value.trim();
    }
  }

  config.advanced.headingTag = hero.headingTag === "h2" ? "h2" : "h1";

  config.visibility.enabled = hero.isEnabled !== false;
  if (Array.isArray(hero.deviceVisibility) && hero.deviceVisibility.length) {
    config.visibility.devices = {
      desktop: hero.deviceVisibility.includes("desktop"),
      tablet: hero.deviceVisibility.includes("tablet"),
      mobile: hero.deviceVisibility.includes("mobile")
    };
  }
  config.schedule = {
    alwaysShow: hero.alwaysShow !== false,
    startDate: hero.startDate ? hero.startDate.slice(0, 10) : null,
    endDate: hero.endDate ? hero.endDate.slice(0, 10) : null
  };

  return normalizeConfig(config);
};
