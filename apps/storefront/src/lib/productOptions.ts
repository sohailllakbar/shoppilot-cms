import { t } from "@shoppilot/shared";

// These rules are shared with the Website Builder preview.
export {
  buildInitialSelectedOptions,
  buildSelectedOptionSnapshots,
  firstMissingOption,
  hasVariantMatrix,
  isChoiceUnavailable,
  isPurchasable,
  needsOptionChoice,
  normalizeProductOptions,
  optionLabel,
  personalTextChoice,
  resolveVariantForSelection,
  selectOption,
  type NormalizedProductOption,
  type SelectedOptionSnapshot
} from "@shoppilot/shared";

/** "Size: M · Colour: Cream", whatever the owner called the choice. */
export const optionsText = (options: Array<{ optionLabel: string; valueLabel: string }> = []) =>
  options
    .map(({ optionLabel: name, valueLabel }) => {
      const label = name.replace(/^(select|choose)\s+/i, "");
      return `${t(`${label.charAt(0).toUpperCase()}${label.slice(1)}`)}: ${t(valueLabel)}`;
    })
    .join(" · ");
