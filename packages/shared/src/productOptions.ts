import { cssColor } from "./colorNames";

/**
 * How sizes, colours and stock work on a product. The store sells by these rules and the
 * Website Builder shows its preview with them, so the two cannot disagree.
 */

export type OptionedVariant = {
  id: string;
  optionSignature: string;
  optionValues: SelectedOptionSnapshot[];
  sku?: string;
  price?: number | null;
  discountPrice?: number | null;
  stock: number;
  image?: string;
  enabled?: boolean;
};

/** The parts of a product these rules need. */
export type OptionedProduct = {
  stock: number;
  sizes?: string[];
  colors?: string[];
  options?: Array<{
    id: string;
    name: string;
    key: string;
    type: "select" | "button" | "color";
    required?: boolean;
    showOnStorefront?: boolean;
    supportLabel?: string;
    supportUrl?: string;
    order?: number;
    source?: "definition" | "legacy" | "custom";
    choices: Array<{ id: string; label: string; value: string; colorHex?: string; image?: string; order?: number; enabled?: boolean }>;
  }>;
  variants?: OptionedVariant[];
  personalText?: { label: string; isRequired?: boolean } | null;
};

export type SelectedOptionSnapshot = {
  optionId: string;
  optionLabel: string;
  valueId: string;
  valueLabel: string;
};

export type NormalizedProductOption = {
  id: string;
  name: string;
  key: string;
  type: "select" | "button" | "color";
  required: boolean;
  showOnStorefront: boolean;
  supportLabel: string;
  supportUrl: string;
  order: number;
  source: "definition" | "legacy" | "custom";
  choices: Array<{
    id: string;
    label: string;
    value: string;
    colorHex: string;
    image: string;
    order: number;
    enabled: boolean;
  }>;
};

export const normalizeProductOptions = (product: OptionedProduct): NormalizedProductOption[] => {
  const savedOptions = (product.options ?? [])
    .filter((option) => option.showOnStorefront !== false && option.choices?.some((choice) => choice.enabled !== false))
    .map((option, order) => ({
      id: option.id,
      name: option.name,
      key: option.key,
      type: option.type,
      required: option.required !== false,
      showOnStorefront: option.showOnStorefront !== false,
      supportLabel: option.supportLabel ?? "",
      supportUrl: option.supportUrl ?? "",
      order: option.order ?? order,
      source: option.source ?? "custom",
      choices: option.choices.map((choice, choiceOrder) => ({
        id: choice.id,
        label: choice.label,
        value: choice.value,
        colorHex: choice.colorHex || (option.type === "color" ? cssColor(choice.label) : ""),
        image: choice.image ?? "",
        order: choice.order ?? choiceOrder,
        enabled: choice.enabled !== false
      }))
    }));

  if (savedOptions.length) {
    return savedOptions.sort((first, second) => (first.order ?? 0) - (second.order ?? 0));
  }

  const legacyOptions: NormalizedProductOption[] = [];
  const sizes = plainChoices(product.sizes);
  const colors = plainChoices(product.colors, true);
  if (sizes.length) legacyOptions.push(plainOption("size", "Size", "button", 0, sizes));
  if (colors.length) legacyOptions.push(plainOption("color", "Color", "color", 1, colors));
  return legacyOptions;
};

const plainOption = (id: string, name: string, type: "button" | "color", order: number, choices: NormalizedProductOption["choices"]): NormalizedProductOption => ({
  id,
  name,
  key: id,
  type,
  required: true,
  showOnStorefront: true,
  supportLabel: "",
  supportUrl: "",
  order,
  source: "legacy",
  choices
});

const plainChoices = (values: string[] = [], isColor = false): NormalizedProductOption["choices"] => {
  const seen = new Set<string>();
  return values.map((value) => value.trim()).filter(Boolean).map((label, order) => {
    // Names with no Latin letters all slug to the same id, so repeats get their position added.
    const slug = slugifyOption(label);
    const id = seen.has(slug) ? `${slug}-${order}` : slug;
    seen.add(id);
    return { id, label, value: id, colorHex: isColor ? cssColor(label) : "", image: "", order, enabled: true };
  });
};

const slugifyOption = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "option";

export const buildSelectedOptionSnapshots = (options: NormalizedProductOption[], selectedOptions: Record<string, string>): SelectedOptionSnapshot[] =>
  options.flatMap((option) => {
    const selectedValue = selectedOptions[option.id];
    const choice = option.choices.find((item) => item.id === selectedValue);
    return choice ? [{ optionId: option.id, optionLabel: option.name, valueId: choice.id, valueLabel: choice.label }] : [];
  });

const buildOptionSignature = (selectedOptions: SelectedOptionSnapshot[]) =>
  selectedOptions
    .map((option) => `${option.optionId}:${option.valueId}`)
    .sort()
    .join("|");

export const resolveVariantForSelection = (product: OptionedProduct, optionSnapshots: SelectedOptionSnapshot[]) => {
  const variants = (product.variants ?? []).filter((variant) => variant.enabled !== false);
  if (!variants.length || !optionSnapshots.length) return null;
  const signature = buildOptionSignature(optionSnapshots);

  return variants.find((variant) => variant.optionSignature === signature) ?? null;
};

/** What to choose for one exact size and colour, for a link that leads to it. Empty when it is not sold. */
export const selectionOfVariant = (product: OptionedProduct, options: NormalizedProductOption[], variantId: string | null | undefined): Record<string, string> => {
  const variant = variantId ? product.variants?.find((item) => item.id === variantId && item.enabled !== false) : undefined;
  return Object.fromEntries((variant?.optionValues ?? []).filter(({ optionId, valueId }) => options.some((option) => option.id === optionId && option.choices.some((choice) => choice.id === valueId && choice.enabled))).map(({ optionId, valueId }) => [optionId, valueId]));
};

export const hasVariantMatrix = (product: OptionedProduct) => Boolean(product.variants?.some((variant) => variant.enabled !== false));

/** Only a choice with no alternative is filled in, so nobody orders a size they did not pick. */
export const buildInitialSelectedOptions = (options: NormalizedProductOption[]): Record<string, string> => {
  const selected: Record<string, string> = {};
  for (const option of options) {
    const choices = option.choices.filter((choice) => choice.enabled);
    if (option.required && choices.length === 1 && choices[0]) selected[option.id] = choices[0].id;
  }
  return selected;
};

const inStockVariants = (product: OptionedProduct) => (product.variants ?? []).filter((variant) => variant.enabled !== false && variant.stock > 0);

/**
 * Each option is checked against the ones above it only: with M chosen, a fit that M does not
 * come in is blocked, but the size itself can always be changed.
 */
export const isChoiceUnavailable = (product: OptionedProduct, options: NormalizedProductOption[], selected: Record<string, string>, optionId: string, valueId: string) => {
  const variants = inStockVariants(product);
  if (!variants.length) return false;

  const wanted = new Map([[optionId, valueId]]);
  for (const option of options.slice(0, options.findIndex((item) => item.id === optionId))) {
    const value = selected[option.id];
    if (value) wanted.set(option.id, value);
  }
  return !variants.some((variant) => variant.optionValues.every(({ optionId: id, valueId: value }) => !wanted.has(id) || wanted.get(id) === value));
};

/** Applies a choice and clears any later one that is not sold together with it. */
export const selectOption = (product: OptionedProduct, options: NormalizedProductOption[], selected: Record<string, string>, optionId: string, valueId: string) => {
  const next = { ...selected, [optionId]: valueId };
  for (const option of options.slice(options.findIndex((item) => item.id === optionId) + 1)) {
    const value = next[option.id];
    if (value && isChoiceUnavailable(product, options, next, option.id, value)) delete next[option.id];
  }
  return next;
};

/** Whether the shopper can buy this: the exact variant once chosen, otherwise anything at all in stock. */
export const isPurchasable = (product: OptionedProduct, options: NormalizedProductOption[], selected: Record<string, string>) => {
  if (!hasVariantMatrix(product)) return product.stock > 0;
  const variant = resolveVariantForSelection(product, buildSelectedOptionSnapshots(options, selected));
  if (variant) return variant.stock > 0;
  return firstMissingOption(options, selected) ? inStockVariants(product).length > 0 : false;
};

export const firstMissingOption = (options: NormalizedProductOption[], selected: Record<string, string>) =>
  options.find((option) => option.required && !selected[option.id]);

/** "Select size" reads as "size" in labels and messages. */
export const optionLabel = (name: string) => name.replace(/^(select|choose)\s+/i, "").trim() || name;

/** True when the shopper has to pick something before this product can go in the bag. */
export const needsOptionChoice = (product: OptionedProduct) =>
  hasVariantMatrix(product) || Boolean(product.personalText?.label && product.personalText.isRequired) || normalizeProductOptions(product).some((option) => option.required);
