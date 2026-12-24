import { ApiError } from "./api-error.js";

type SelectedOption = { optionId: string; valueId: string; valueLabel: string };

type ProductWithOptions = {
  name: string;
  sizes?: string[] | null;
  colors?: string[] | null;
  options?: Array<{
    id: string;
    name: string;
    required?: boolean | null;
    showOnStorefront?: boolean | null;
    choices: Array<{ id: string; enabled?: boolean | null }>;
  }> | null;
};

const cleanName = (name: string) => name.replace(/^(select|choose)\s+/i, "").trim().toLowerCase();

/**
 * Rejects a bag line that does not say which size, colour or other option to pack.
 * Mirrors what the storefront offers: saved options when there are any, otherwise the
 * product's plain size and colour lists.
 */
export const assertOptionsChosen = (product: ProductWithOptions, selectedOptions: SelectedOption[] = []) => {
  const selected = new Map(selectedOptions.map((option) => [option.optionId, option]));
  const savedOptions = (product.options ?? []).filter(
    (option) => option.showOnStorefront !== false && option.choices.some((choice) => choice.enabled !== false)
  );

  if (savedOptions.length) {
    for (const option of savedOptions) {
      const choice = selected.get(option.id);
      if (!choice) {
        if (option.required !== false) throw new ApiError(400, `Please choose a ${cleanName(option.name)} for ${product.name}`);
        continue;
      }
      if (!option.choices.some((item) => item.enabled !== false && item.id === choice.valueId)) {
        throw new ApiError(400, `The chosen ${cleanName(option.name)} is no longer available for ${product.name}`);
      }
    }
    return;
  }

  // Plain lists have no ids of their own, so the choice is matched by its label.
  const plainLists: Array<[string, string[]]> = [
    ["size", product.sizes ?? []],
    ["color", product.colors ?? []]
  ];
  for (const [id, values] of plainLists) {
    const available = values.map((value) => value.trim()).filter(Boolean);
    if (!available.length) continue;
    const choice = selected.get(id);
    if (!choice) throw new ApiError(400, `Please choose a ${id} for ${product.name}`);
    if (!available.includes(choice.valueLabel.trim())) {
      throw new ApiError(400, `The chosen ${id} is no longer available for ${product.name}`);
    }
  }
};
