import { say } from "@shoppilot/shared";
import type { ProductPageForm } from "./productPageForm";

type NoteInput = {
  form: ProductPageForm;
  product: { images: string[]; shortDescription: string; sku: string; tags: string[] };
  view: { canBuy: boolean; needsChoice: boolean; stock: number; lowStockLabel: string; chosen: unknown[] };
  hasOptions: boolean;
  hasSizes: boolean;
  hasSizeHelp: boolean;
  categoryName: string;
  attributeCount: number;
  /** Null while it is still loading. */
  relatedCount: number | null;
  returnsAreHidden: boolean;
};

const listed = (words: string[]) => (words.length > 1 ? `${words.slice(0, -1).join(", ")} or ${words[words.length - 1]}` : words[0] ?? "");

/** Why something that is turned on cannot be seen. Without this, a working switch looks broken. */
export const previewNotes = ({ form, product, view, hasOptions, hasSizes, hasSizeHelp, categoryName, attributeCount, relatedCount, returnsAreHidden }: NoteInput): string[] => {
  const notes: string[] = [];
  const showsBlock = (id: string) => form.productPageInfoBlocks.some((block) => block.id === id && block.enabled);

  if (!product.images.length) notes.push("This product has no photo yet, so shoppers see a hanger picture.");
  else if (form.productPageZoomMode === "hover") notes.push("On a computer, the photo zooms in when a shopper points at it. A click opens it full screen.");
  else if (form.productPageZoomMode === "click") notes.push("A click on the photo opens it full screen.");

  if (product.images.length === 1 && form.productPageShowThumbnails && form.productPageMediaLayout !== "clean") {
    notes.push("Small photos appear when a product has two or more photos. This one has 1.");
  }

  const missing = [
    showsBlock("shortDescription") && !product.shortDescription.trim() ? "short description" : "",
    showsBlock("sku") && !product.sku.trim() ? "SKU" : "",
    showsBlock("tags") && !product.tags.length ? "tags" : ""
  ].filter(Boolean);
  if (missing.length) notes.push(`This product has no ${listed(missing)}, so nothing is shown there.`);

  if (hasOptions && form.productPageShowVariantSummary && !view.chosen.length) {
    notes.push(say`Tap a size or colour to see "${form.productPageVariantSummaryLabel.trim() || "Selected options"}".`);
  }

  if (view.canBuy) {
    notes.push(
      form.productPageCartFeedbackStyle === "redirect"
        ? "After Add to bag, the shopper goes to the bag page."
        : `After Add to bag, a short message appears ${form.productPageCartFeedbackStyle === "toast" ? "at the top of the screen" : "under the buttons"}.`
    );
  }

  const from = form.productPageLowStockThreshold;
  if (form.productPageShowLowStockMessage && from > 0 && view.canBuy && !view.lowStockLabel) {
    notes.push(
      view.needsChoice
        ? say`"Only ${from} left" appears after a shopper picks a size or colour with ${from} or fewer left.`
        : `"Only ${from} left" appears when ${from} or fewer are left. This one has ${view.stock}.`
    );
  }

  if (form.productPageShowSizeGuide && hasSizes && !hasSizeHelp) {
    notes.push(`The size guide needs a size chart. You can add one to the category${categoryName ? ` "${categoryName}"` : ""}.`);
  }
  if (form.productPageShowAttributes && !attributeCount) notes.push("Nothing is answered yet under \"What shoppers ask\" for this product, so that part is hidden.");
  if (returnsAreHidden) notes.push("Returns are not mentioned, because the return days in Settings are 0.");
  if (form.productPageShowRelatedProducts && relatedCount === 0) notes.push("There are no other products to suggest yet, so that part is hidden.");

  return notes;
};
