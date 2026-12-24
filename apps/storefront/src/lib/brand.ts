import { brandCssVariables, brandPalette } from "@shoppilot/shared";
import { getStorefrontStorageItem, loadSiteSettings, setStorefrontStorageItem } from "./storefront";

const storageKey = "shoppilot_brand_colors";

const paint = (primaryColor: unknown, secondaryColor: unknown) => {
  for (const [name, value] of Object.entries(brandCssVariables(brandPalette(primaryColor, secondaryColor)))) {
    document.documentElement.style.setProperty(name, value);
  }
};

/** Paints the store in its own colours: at once from the last visit, then from Settings. */
export const applyBrandColors = () => {
  try {
    const saved = JSON.parse(getStorefrontStorageItem(storageKey) ?? "null") as unknown;
    if (Array.isArray(saved)) paint(saved[0], saved[1]);
  } catch {
    // Storage can be blocked or hold something old; the defaults in index.css stay.
  }

  void loadSiteSettings().then(({ primaryColor, secondaryColor }) => {
    if (!primaryColor && !secondaryColor) return;
    paint(primaryColor, secondaryColor);
    try {
      setStorefrontStorageItem(storageKey, JSON.stringify([primaryColor, secondaryColor]));
    } catch {
      // Only costs the head start on the next visit.
    }
  });
};
