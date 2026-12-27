import type { SelectedOptionSnapshot } from "../productOptions";

/** Parts of the product page that the owner adds to some products only. */

export type PhotoStoryRow = { image: string; title?: string; text?: string };
export type ProductBeforeAfter = { before: string; after: string; note?: string };
/** Something the buyer writes, such as a name to engrave. */
export type PersonalText = { label: string; hint?: string; maxLength: number; isRequired?: boolean };

/** The server knows it by the same name: see apps/api/src/utils/personal-text.ts. */
export const personalTextId = "own.text";

/** Travels to the bag beside the size and colour. The server checks it once more, and gives it its own id. */
export const personalTextChoice = (offer: PersonalText | null | undefined, text: string): SelectedOptionSnapshot[] =>
  offer?.label && text.trim() ? [{ optionId: personalTextId, optionLabel: offer.label, valueId: "text", valueLabel: text.trim() }] : [];
