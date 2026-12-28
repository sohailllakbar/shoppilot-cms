import { countCombinations, emptyProductForm, maxVariants, namedOption, newOption, productPayload, slugify, syncVariants, withChoices } from "../productData";
import type { Category, Product, ProductAttributeValue, ProductOption, ProductVariant } from "../types";
import { cutText } from "./htmlText";
import type { OldProduct, OldVariant } from "./oldShopFile";

// Turns a product of another platform into one of ours. What does not fit is said in words, never dropped in silence.

export type MovedProduct = ReturnType<typeof productPayload>;
export type Moving = { payload: MovedProduct; /** What the owner pays. It is kept apart from the product, because shoppers never see it. */ costs: Array<{ variantId: string; cost: number }>; notes: string[] };
/** What is used already, in the shop and by the products before this one. */
export type Taken = { slugs: Set<string>; codes: Set<string> };

const maxChoices = 60;
const maxDetails = 80;
const short = (text: string, limit: number) => text.trim().slice(0, limit).trim();
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export const takenIn = (products: Product[]): Taken => ({
  slugs: new Set(products.map(({ slug }) => slug)),
  codes: new Set(products.flatMap(({ sku, variants }) => [sku, ...(variants ?? []).map((variant) => variant.sku)]).filter(Boolean).map((code) => code.toLowerCase()))
});

/** Finds products that came along before, so that the same file can be used again after a break. */
export const findHere = (products: Product[]) => {
  const own = products.filter(({ isSample }) => !isSample);
  const codes = takenIn(own).codes;
  const names = new Map<string, number>();
  for (const { name } of own) names.set(name.trim().toLowerCase(), (names.get(name.trim().toLowerCase()) ?? 0) + 1);
  return (old: OldProduct) => {
    const name = short(old.name, 160).toLowerCase();
    // Two products of the same name in the file need two in the shop.
    const left = names.get(name) ?? 0;
    if (left) names.set(name, left - 1);
    return left > 0 || [old.sku, ...old.variants.map(({ sku }) => sku)].some((code) => code && codes.has(code.toLowerCase()));
  };
};

const freeOne = (wanted: string, taken: Set<string>, limit: number) => {
  let free = wanted;
  for (let number = 2; taken.has(free.toLowerCase()); number += 1) free = `${wanted.slice(0, limit - 5).replace(/-+$/, "")}-${number}`;
  taken.add(free.toLowerCase());
  return free;
};

const optionsOf = (old: OldProduct): ProductOption[] => {
  const used = new Set<string>();
  return old.options.map(({ name, values }, index) => {
    const label = short(name, 80);
    const option = namedOption(label);
    // "Size" and "Shoe size" would both be the size. The second one is a choice of its own.
    const own = option.id.startsWith("option-") || used.has(option.id) ? { ...newOption("other", label), id: `option-${index + 1}`, key: used.has(slugify(label)) ? `option-${index + 1}` : slugify(label).slice(0, 80).replace(/-+$/, "") || `option-${index + 1}` } : option;
    used.add(own.id).add(own.key);
    return { ...withChoices(own, values.map((value) => short(value, 80))), order: index };
  });
};

/** Which row of the file a choice of ours comes from. An empty value stands for every size or colour. */
const findOld = (old: OldProduct, variant: ProductVariant, options: ProductOption[]) =>
  old.variants
    .filter(({ values }) => options.every((option, index) => !values[index] || same(short(values[index], 80), variant.optionValues.find(({ optionId }) => optionId === option.id)?.valueLabel ?? "")))
    .sort((a, b) => b.values.filter(Boolean).length - a.values.filter(Boolean).length)[0];

const paidFor = ({ price, salePrice }: OldVariant) => salePrice ?? price ?? 0;

/** What the owner pays: one number for the whole product, or one for each size that differs. */
const costsOf = (old: OldProduct, variants: ProductVariant[], options: ProductOption[]) => {
  const each = variants.flatMap((variant) => { const cost = findOld(old, variant, options)?.cost; return cost ? [{ variantId: variant.id, cost }] : []; });
  const known = old.variants.flatMap(({ cost }) => (cost ? [cost] : []));
  if (!known.length) return [];
  // Sizes that are counted together have one cost. The highest one does not promise too much.
  return variants.length && new Set(known).size > 1 ? each : [{ variantId: "", cost: Math.max(...known) }];
};

const detailsOf = (old: OldProduct): ProductAttributeValue[] => {
  const keys = new Set<string>();
  return old.details.slice(0, maxDetails).map(([label, value], order) => {
    const key = freeOne(slugify(label).slice(0, 70).replace(/-+$/, "") || `detail-${order + 1}`, keys, 80);
    return { id: key, key, label: short(label, 120), type: "text", value: short(value, 4000), showOnStorefront: true, useForVariants: false, order, source: "custom" };
  });
};

export type MoveChoices = {
  categoryId: string;
  /** For products that the file has no number of pieces for. */
  pieces: number;
  /** Keeps everything out of the store until the owner has looked. */
  isHidden: boolean;
};

export const moveProduct = (old: OldProduct, { categoryId, pieces, isHidden }: MoveChoices, taken: Taken): Moving | { problem: string } => {
  const notes = [...old.notes];
  const options = optionsOf(old);
  const tooLong = options.find(({ choices }) => choices.length > maxChoices);
  if (tooLong) return { problem: `“${tooLong.name}” has ${tooLong.choices.length} choices. One product can have ${maxChoices}. Please make two products of it.` };
  const combinations = countCombinations(options);
  if (combinations > maxVariants) return { problem: `Its choices make ${combinations} kinds together. One product can have ${maxVariants}. Please make two products of it.` };

  const priced = old.variants.filter(({ price }) => price);
  const cheapest = priced.reduce<OldVariant | undefined>((best, variant) => (!best || paidFor(variant) < paidFor(best) ? variant : best), undefined);
  if (!cheapest) notes.push("The file has no price for it, so it is hidden. Write the price, and then show it.");

  // Pieces that were counted together stay together, when nothing else differs between the sizes.
  const isComplete = combinations === old.variants.length && old.variants.every(({ values }) => values.every(Boolean));
  const isSamePrice = priced.length === old.variants.length && priced.every(({ price, salePrice }) => price === cheapest?.price && salePrice === cheapest?.salePrice);
  const isTogether = old.sharedStock !== null && options.length > 0 && isComplete && isSamePrice;
  const forSale = old.variants.filter(({ price }) => price).length;
  if (old.sharedStock !== null && !isTogether) notes.push(`Its ${old.sharedStock} pieces were counted for all sizes together. We shared them out, so please check them.`);
  if (isTogether && old.variants.some(({ sku }) => sku)) notes.push("Its pieces are counted for all sizes together, so the sizes have no codes of their own here.");
  const share = (index: number) => (old.sharedStock === null || !forSale ? null : Math.floor(old.sharedStock / forSale) + (index < old.sharedStock % forSale ? 1 : 0));

  const code = old.sku.length >= 2 && old.sku.length <= 120 ? old.sku : (slugify(old.slug || old.name).slice(0, 60).replace(/-+$/, "") || "item").toUpperCase().padEnd(2, "1");
  const sku = freeOne(code, taken.codes, 120);
  if (old.sku && sku !== old.sku) notes.push(`Its code ${short(old.sku, 60)} is used by another product or does not fit, so it has the code ${sku} here.`);

  const usedIds = new Set<string>();
  let missingCodes = 0;
  const variants = isTogether
    ? []
    : syncVariants(options, []).map((variant): ProductVariant => {
        const from = findOld(old, variant, options);
        const isForSale = Boolean(from?.price);
        const isLikeProduct = from?.price === cheapest?.price && from?.salePrice === cheapest?.salePrice;
        const shared = isForSale ? share(old.variants.filter(({ price }) => price).indexOf(from!)) : null;
        // One row of the file can stand for several sizes. Its code goes to the first of them.
        let ownCode = from?.sku.slice(0, 120) ?? "";
        if (ownCode && taken.codes.has(ownCode.toLowerCase())) {
          missingCodes += 1;
          ownCode = "";
        }
        return {
          ...variant,
          id: freeOne(variant.id, usedIds, 80),
          title: short(variant.title, 180),
          sku: freeOne(ownCode || `${sku.slice(0, 60)}-${variant.optionValues.map(({ valueId }) => valueId).join("-")}`.toUpperCase().slice(0, 110), taken.codes, 120),
          price: isForSale && !isLikeProduct ? from!.price : null,
          discountPrice: isForSale && !isLikeProduct ? from!.salePrice : null,
          stock: isForSale ? shared ?? from!.stock ?? pieces : 0,
          image: from?.image ?? "",
          enabled: isForSale
        };
      });
  if (missingCodes) notes.push(`${missingCodes === 1 ? "One size had a code" : `${missingCodes} sizes had codes`} that another one has too. ${missingCodes === 1 ? "It has" : "They have"} a new code.`);

  const text = cutText(old.text, 5000);
  if (text !== old.text) notes.push(`Its description has ${old.text.length} letters. The first ${text.length} came along.`);
  const name = short(old.name, 160);
  if (name !== old.name.trim()) notes.push("Its name was too long, so the end is missing.");
  const wantedSlug = slugify(old.slug || old.name).slice(0, 170).replace(/-+$/, "");
  const slug = freeOne(wantedSlug.length >= 2 ? wantedSlug : `product-${slugify(sku) || old.line}`, taken.slugs, 180);
  if (old.slug && slug !== old.slug) notes.push(`Its web address is new: /products/${slug}`);
  if (old.details.length > maxDetails) notes.push(`It has ${old.details.length} details. The first ${maxDetails} came along.`);

  const payload = productPayload({
    ...emptyProductForm(),
    name,
    slug,
    category: categoryId,
    price: String(cheapest?.price ?? 0),
    discountPrice: cheapest?.salePrice ? String(cheapest.salePrice) : "",
    stock: String(old.sharedStock ?? old.variants[0]?.stock ?? pieces),
    sku,
    shortDescription: cutText(old.shortText, 500),
    description: text || old.shortText,
    images: old.images,
    // Colours keep their photos, also when the pieces are not counted for each of them.
    options: options.map((option, index) => ({ ...option, choices: option.choices.map((choice) => ({ ...choice, image: isTogether && option.type === "color" ? old.variants.find(({ values, image }) => image && same(values[index] ?? "", choice.label))?.image ?? "" : "" })) })),
    countEach: !isTogether,
    variants,
    attributes: detailsOf(old),
    metaTitle: short(old.seoTitle, 160),
    metaDescription: short(old.seoText, 300),
    isFeatured: old.isFeatured,
    isActive: old.isVisible && !isHidden && Boolean(cheapest)
  });
  return { payload: { ...payload, tags: [...new Set(old.tags.map((tag) => short(tag, 80)).filter(Boolean))] }, costs: costsOf(old, variants, options), notes };
};

/** Links to the old shop die with it, so every photo gets an address here. One that could not be copied goes. */
export const photosOf = ({ images, options, variants }: MovedProduct) => [...new Set([...images, ...variants.map(({ image }) => image), ...options.flatMap(({ choices }) => choices.map(({ image }) => image ?? ""))].filter(Boolean))];

export const withPhotos = (payload: MovedProduct, copied: Map<string, string>): MovedProduct => {
  const here = (link = "") => copied.get(link) ?? "";
  return {
    ...payload,
    images: [...new Set(payload.images.map(here).filter(Boolean))],
    variants: payload.variants.map((variant) => ({ ...variant, image: here(variant.image) })),
    options: payload.options.map((option) => ({ ...option, choices: option.choices.map((choice) => ({ ...choice, image: here(choice.image) })) }))
  };
};

/** The first platform can send a photo smaller, which saves time and space. */
export const photoToFetch = (link: string) => {
  const url = new URL(link);
  if (/\/s\/files\/|\/cdn\/shop\//.test(url.pathname)) url.searchParams.set("width", "2400");
  return url.href;
};

/** For what had no category in the old shop. */
export const otherCategory = "Other";

export type OldCategory = { name: string; count: number; /** The category of ours with the same name. */ id: string };

export const categoriesOf = (products: OldProduct[], categories: Category[]): OldCategory[] => {
  const counts = new Map<string, OldCategory>();
  for (const { category } of products) {
    const key = category.toLowerCase();
    const known = counts.get(key);
    if (known) known.count += 1;
    else {
      const wanted = category || otherCategory;
      counts.set(key, { name: category, count: 1, id: categories.find(({ name, slug }) => same(name, wanted) || (slug && slug === slugify(wanted)))?._id ?? "" });
    }
  }
  return [...counts.values()].sort((a, b) => b.count - a.count);
};

export const newCategory = (name: string, categories: Category[]) => {
  const slugs = new Set(categories.map(({ slug }) => slug));
  const title = short(name, 120);
  const slug = slugify(title).slice(0, 130).replace(/-+$/, "");
  return { name: title.length < 2 ? `${title} products` : title, slug: freeOne(slug.length < 2 ? "category" : slug, slugs, 140) };
};
