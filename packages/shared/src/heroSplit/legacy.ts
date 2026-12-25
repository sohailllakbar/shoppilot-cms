import { readColor } from "../heroCore/colors";
import { defaultPrimaryButton, defaultSecondaryButton } from "../heroCore/defaults";
import { legacyButton, legacyDescriptionSizes, legacyFocalPoints } from "../heroCore/legacy";
import { cloneSplitConfig, createDefaultSplitConfig } from "./defaults";
import { normalizeSplitConfig } from "./normalize";
import { isPhotoPanel, isWordsPanel } from "./panels";
import type { SplitConfig } from "./types";

/**
 * The flat fields the classic hero form stored for a Split. Only the ones that
 * map onto the new Split are listed; everything else is ignored.
 */
export type LegacySplitFields = {
  isEnabled?: boolean;
  textAlign?: string;
  eyebrowText?: string;
  title?: string;
  highlightedText?: string;
  subtitle?: string;
  textColor?: string;
  headingSize?: string;
  subtitleSize?: string;
  sideImage?: string;
  desktopImage?: string;
  sideImagePosition?: string;
  imageAlt?: string;
  imageFit?: string;
  imageCropMode?: string;
  imagePosition?: string;
  imageFocalPoint?: string;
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

/** The classic heading sizes were tuned for a full-width hero; in half a row they map to smaller pixel sizes. */
const splitHeadingSizes: Record<string, number> = { small: 36, medium: 44, large: 52, extra_large: 64 };

/**
 * Builds a Split config from the classic flat fields, so a merchant who already
 * has a live Split opens the new editor looking at *their* photo, words and
 * buttons — not a blank default. What the old model could express but this one
 * does not carry over yet (the badge text) is dropped rather than approximated,
 * and the editor says so. The old form's "Background Color", "Border Radius" and
 * "Section Spacing" never reached the website for a Split, so they are not
 * converted: the live Split always had a dark panel and large rounded corners,
 * which an upgraded hero keeps until the merchant picks a style.
 */
export const configFromLegacySplit = (hero: LegacySplitFields): SplitConfig => {
  const config = cloneSplitConfig(createDefaultSplitConfig());
  const photo = config.panels.find(isPhotoPanel)!;
  const words = config.panels.find(isWordsPanel)!;
  const textColor = readColor(hero.textColor, "#ffffff");

  // The live classic Split always had a dark panel and the theme font, so an
  // upgraded hero starts there and looks unchanged; the style gallery is one click away.
  photo.fallbackColor = "#1e293b";
  words.background.color = "#020617";
  words.typography.fontFamily = "theme";
  words.typography.headingWeight = 700;
  words.typography.headingLineHeight = 1.05;
  words.typography.headingLetterSpacing = -15;
  words.typography.eyebrowSize = 13;
  words.typography.highlightColor = "#e8c9a0";
  words.typography.highlightStyle = "color";
  words.typography.eyebrowStyle = "plain";

  const photoUrl = (hero.sideImage || hero.desktopImage || "").trim();
  photo.images.desktop = photoUrl ? { url: photoUrl, width: 0, height: 0 } : null;
  photo.altText = hero.imageAlt ?? "";
  photo.fit = (hero.imageCropMode ?? hero.imageFit) === "contain" ? "contain" : "cover";
  photo.responsive.base.focal = legacyFocalPoints[hero.imageFocalPoint ?? hero.imagePosition ?? "center"] ?? photo.responsive.base.focal;

  words.content.eyebrow = hero.eyebrowText ?? words.content.eyebrow;
  words.content.heading = hero.title ?? words.content.heading;
  words.content.highlight = hero.highlightedText ?? "";
  words.content.description = hero.subtitle ?? words.content.description;
  words.typography.headingColor = textColor;
  words.typography.descriptionColor = textColor;
  words.typography.eyebrowColor = textColor;

  const base = words.responsive.base;
  base.align = hero.textAlign === "center" || hero.textAlign === "right" ? hero.textAlign : "left";
  base.headingSize = splitHeadingSizes[hero.headingSize ?? "large"] ?? base.headingSize;
  base.descriptionSize = legacyDescriptionSizes[hero.subtitleSize ?? "medium"] ?? base.descriptionSize;
  base.showPrimaryButton = hero.showPrimaryButton !== false;
  base.showSecondaryButton = hero.showSecondaryButton === true;

  words.buttons.primary = legacyButton(
    defaultPrimaryButton(),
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
  words.buttons.secondary = legacyButton(
    defaultSecondaryButton(),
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
    const phone = words.copy.mobile;
    const written = {
      heading: hero.mobileTitle,
      description: hero.mobileSubtitle,
      primaryLabel: hero.mobilePrimaryButtonText,
      secondaryLabel: hero.mobileSecondaryButtonText
    } as const;
    for (const [key, value] of Object.entries(written) as Array<[keyof typeof written, string | undefined]>) {
      if (value?.trim()) phone[key] = value.trim();
    }
  }

  // The classic form's default (and the model's) is the photo on the right.
  config.panels = hero.sideImagePosition === "left" ? [photo, words] : [words, photo];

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

  return normalizeSplitConfig(config);
};
