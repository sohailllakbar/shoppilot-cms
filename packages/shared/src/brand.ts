import { blendHex, contrastRatio, hexToRgb, isHexColor } from "./heroCore/colors";

export const defaultBrandColor = "#020617";
const white = "#ffffff";

export type BrandPalette = {
  /** Button background. */
  brand: string;
  onBrand: string;
  brandHover: string;
  /** The brand colour for text and outlines on the page, darkened only when it would be hard to read. */
  brandInk: string;
  /** Highlights, such as sale labels. */
  accent: string;
  onAccent: string;
};

const against = (a: string, b: string) => contrastRatio(a, b) ?? 1;

/** Buttons in a colour this close to the page disappear on it. */
export const isTooLightForButtons = (color: string, page = white) => isHexColor(color) && against(color, page) < 1.25;

/** White text where it is readable, otherwise whichever of white and near-black reads better. */
const textOn = (background: string) =>
  against(background, white) >= 4.5 || against(background, white) >= against(background, defaultBrandColor) ? white : defaultBrandColor;

const readableOn = (page: string, color: string) => {
  let result = color;
  for (let darken = 10; darken <= 100 && against(result, page) < 4.5; darken += 10) result = blendHex("#000000", darken, color);
  return result;
};

const hoverOf = (background: string, text: string) => {
  // Always moves away from the text colour, except from near-black, which cannot get darker.
  if (text === white && against(background, white) < 12) return blendHex("#000000", 15, background);
  return blendHex(white, 15, background);
};

/** Everything the storefront needs from the two colours in Settings. Wrong or unusable values fall back to near-black. */
export const brandPalette = (primaryColor: unknown, secondaryColor: unknown, page = white): BrandPalette => {
  const brand = isHexColor(primaryColor) && !isTooLightForButtons(primaryColor, page) ? primaryColor : defaultBrandColor;
  const accent = isHexColor(secondaryColor) ? secondaryColor : brand;
  const onBrand = textOn(brand);
  return { brand, onBrand, brandHover: hoverOf(brand, onBrand), brandInk: readableOn(page, brand), accent, onAccent: textOn(accent) };
};

/** The palette as CSS variables ("r g b", so Tailwind can still add opacity). */
export const brandCssVariables = (palette: BrandPalette): Record<string, string> => {
  const channels = (hex: string) => {
    const { r, g, b } = hexToRgb(hex);
    return `${r} ${g} ${b}`;
  };
  return {
    "--brand": channels(palette.brand),
    "--on-brand": channels(palette.onBrand),
    "--brand-hover": channels(palette.brandHover),
    "--brand-ink": channels(palette.brandInk),
    "--accent": channels(palette.accent),
    "--on-accent": channels(palette.onAccent)
  };
};
