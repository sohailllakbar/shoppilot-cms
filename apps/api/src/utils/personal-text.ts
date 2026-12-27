import { createHash } from "node:crypto";
import { ApiError } from "./api-error.js";

/**
 * Words the buyer writes for one product, such as a name to engrave. They travel with the size and the
 * colour, so the bag, the order, the emails and the invoice show them without any extra work.
 */

/** With a dot, which an option of the owner cannot have. The storefront uses the same name. */
export const personalTextId = "own.text";

export type SelectedOption = { optionId: string; optionLabel: string; valueId: string; valueLabel: string };
type PersonalizedProduct = { name: string; personalText?: { label: string; maxLength: number; isRequired?: boolean | null } | null };

/** One line, without the invisible signs that can turn the text around on the label. */
const cleanText = (text: string) => text.normalize("NFC").replace(/\s+/g, " ").replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, "").trim();

/** The chosen options with the buyer's words checked. The server gives them their name, not the browser. */
export const checkPersonalText = <Option extends SelectedOption>(product: PersonalizedProduct, options: Option[] = []): Array<Option | SelectedOption> => {
  const rest = options.filter((option) => option.optionId !== personalTextId);
  const text = cleanText(options.find((option) => option.optionId === personalTextId)?.valueLabel ?? "");
  const offer = product.personalText;

  if (!offer?.label) {
    if (text) throw new ApiError(400, `${product.name} can no longer have your own text. Please remove it from your bag and add it again.`);
    return rest;
  }
  if (!text) {
    if (offer.isRequired) throw new ApiError(400, `Please write the text for ${product.name}: ${offer.label}`);
    return rest;
  }
  if ([...text].length > offer.maxLength) throw new ApiError(400, `${offer.label}: please use ${offer.maxLength} letters or less`);
  return [...rest, { optionId: personalTextId, optionLabel: offer.label, valueId: createHash("sha256").update(text).digest("hex").slice(0, 12), valueLabel: text }];
};

const signatureOf = (options: Array<{ optionId: string; valueId: string }>) => options.map((option) => `${option.optionId}:${option.valueId}`).sort().join("|");

/** Two rings with different names on them are two lines in the bag. */
export const lineSignature = (options: Array<{ optionId: string; valueId: string }> = []) => signatureOf(options);

/** The size and colour alone, which is what the stock is counted by. */
export const variantSignature = (options: Array<{ optionId: string; valueId: string }> = []) => signatureOf(options.filter((option) => option.optionId !== personalTextId));
