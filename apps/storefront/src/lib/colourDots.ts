import { cssColor } from "@shoppilot/shared";
import { normalizeProductOptions } from "./productOptions";
import type { Product } from "./storefront";

export type ColourDot = { label: string; hex: string; photo: string };

/** The colours of a product for its card, each with its own photo when a variant has one. One colour is not a choice. */
export const colourDots = (product: Product): { dots: ColourDot[]; more: number } => {
  const option = normalizeProductOptions(product).find((item) => item.type === "color" || item.key === "color");
  const choices = option?.choices.filter((choice) => choice.enabled !== false) ?? [];
  if (!option || choices.length < 2) return { dots: [], more: 0 };

  const dots = choices.flatMap((choice) => {
    const hex = choice.colorHex || cssColor(choice.label);
    if (!hex) return [];
    const variant = product.variants?.find((item) => item.enabled !== false && item.image && item.optionValues.some((value) => value.optionId === option.id && value.valueId === choice.id));
    return { label: choice.label, hex, photo: variant?.image ?? "" };
  });
  const shown = dots.slice(0, 4);
  return { dots: shown, more: shown.length ? choices.length - shown.length : 0 };
};
