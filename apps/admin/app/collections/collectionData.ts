import type { PickedProduct } from "../components/ProductPicker";
import { here } from "../lib/local";
import { slugify } from "../products/productData";
import type { Collection, CollectionSourceType } from "./types";

/** What is in a collection, in the words of a shop owner. */
export const sources: Array<{ id: CollectionSourceType; name: string; text: string }> = [
  { id: "manual", name: "Products I choose", text: "You pick them, in your own order" },
  { id: "category", name: "One category", text: "New products of it come in by themselves" },
  { id: "latest", name: "The newest first", text: "Everything, with the newest on top" },
  { id: "sale", name: "On sale", text: "Everything that is cheaper now" },
  { id: "featured", name: "Featured products", text: "The ones you marked as featured" },
  { id: "tag", name: "By a search word", get text() { return `All products with a word such as “${here().feast.toLowerCase()}”`; } }
];

export type CollectionForm = {
  name: string;
  description: string;
  image: string;
  sourceType: CollectionSourceType;
  linkedCategory: string;
  picked: PickedProduct[];
  productTags: string;
  filterCategories: string[];
  minPrice: string;
  maxPrice: string;
  filterSizes: string;
  filterColors: string;
  inStockOnly: boolean;
  isActive: boolean;
  mobileImage: string;
  ogImage: string;
  slug: string;
  metaTitle: string;
  metaDescription: string;
};

export const emptyCollection: CollectionForm = {
  name: "", description: "", image: "", sourceType: "manual", linkedCategory: "", picked: [], productTags: "", filterCategories: [], minPrice: "", maxPrice: "", filterSizes: "", filterColors: "", inStockOnly: false, isActive: true, mobileImage: "", ogImage: "", slug: "", metaTitle: "", metaDescription: ""
};

const idOf = (value: Collection["linkedCategory"]) => (typeof value === "string" ? value : value?._id ?? "");
const words = (text: string) => [...new Set(text.split(",").map((word) => word.trim()).filter(Boolean))];
const amount = (value: string) => (value.trim() ? Number(value) : null);

/** `products` are the ones chosen by hand, which the collection only knows by their id. */
export const formFromCollection = (collection: Collection, products: PickedProduct[]): CollectionForm => {
  const byId = new Map(products.map((product) => [product._id, product]));
  return {
    name: collection.name,
    description: collection.description,
    image: collection.image,
    sourceType: collection.sourceType,
    linkedCategory: idOf(collection.linkedCategory),
    // One that was deleted since is not in the answer, and leaves the collection at the next save.
    picked: collection.linkedProducts.flatMap((id) => byId.get(id) ?? []),
    productTags: collection.productTags.join(", "),
    filterCategories: collection.filterCategories,
    minPrice: collection.minPrice === null ? "" : String(collection.minPrice),
    maxPrice: collection.maxPrice === null ? "" : String(collection.maxPrice),
    filterSizes: collection.filterSizes.join(", "),
    filterColors: collection.filterColors.join(", "),
    inStockOnly: collection.inStockOnly,
    isActive: collection.isActive,
    mobileImage: collection.mobileImage,
    ogImage: collection.ogImage,
    slug: collection.slug,
    metaTitle: collection.metaTitle,
    metaDescription: collection.metaDescription
  };
};

export const newAddress = (name: string, kind = "collection") => slugify(name).slice(0, 140).replace(/-+$/, "") || `${kind}-${Math.random().toString(36).slice(2, 8)}`;

export const findProblem = (form: CollectionForm) => {
  const [min, max] = [amount(form.minPrice), amount(form.maxPrice)];
  if (form.name.trim().length < 2) return "Write a name for this collection.";
  if (form.sourceType === "category" && !form.linkedCategory) return "Choose which category it shows.";
  if (form.sourceType === "manual" && !form.picked.length) return "Choose at least one product.";
  if (form.sourceType === "tag" && !words(form.productTags).length) return "Write the search word its products have.";
  if ([min, max].some((price) => price !== null && !(price >= 0))) return "A price can only have numbers.";
  if (min !== null && max !== null && min > max) return "The lowest price is higher than the highest price.";
  if (form.slug.trim() && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(form.slug.trim())) return "A web address can only have small letters, numbers and a line between words: summer-gifts";
  return "";
};

/** Rules of another kind of collection are left out, so they cannot hide products later. */
export const collectionPayload = (form: CollectionForm) => {
  const isByHand = form.sourceType === "manual";
  return {
    name: form.name.trim(),
    slug: form.slug.trim() || newAddress(form.name),
    description: form.description.trim(),
    image: form.image,
    mobileImage: form.mobileImage,
    ogImage: form.ogImage,
    sourceType: form.sourceType,
    linkedCategory: form.sourceType === "category" ? form.linkedCategory : null,
    linkedProducts: isByHand ? form.picked.map(({ _id }) => _id) : [],
    productTags: form.sourceType === "tag" ? words(form.productTags) : [],
    filterCategories: isByHand || form.sourceType === "category" ? [] : form.filterCategories,
    filterSizes: isByHand ? [] : words(form.filterSizes),
    filterColors: isByHand ? [] : words(form.filterColors),
    minPrice: isByHand ? null : amount(form.minPrice),
    maxPrice: isByHand ? null : amount(form.maxPrice),
    inStockOnly: form.inStockOnly,
    isActive: form.isActive,
    metaTitle: form.metaTitle.trim(),
    metaDescription: form.metaDescription.trim()
  };
};

/** Asks for the products this collection would hold now. Null while something is missing, or for a rule the list cannot ask for. */
export const previewPath = (form: CollectionForm) => {
  const { sourceType, linkedCategory, productTags, minPrice, maxPrice, inStockOnly, isActive: _isActive, ...rules } = collectionPayload(form);
  if (sourceType === "manual" || (sourceType === "category" && !linkedCategory) || (sourceType === "tag" && productTags.length !== 1)) return null;
  if (rules.filterCategories.length || rules.filterSizes.length || rules.filterColors.length) return null;
  if ([minPrice, maxPrice].some(Number.isNaN) || (minPrice !== null && maxPrice !== null && minPrice > maxPrice)) return null;
  const query = new URLSearchParams({ limit: "6", isActive: "true", sort: sourceType === "latest" ? "newest" : "featured" });
  if (linkedCategory) query.set("category", linkedCategory);
  if (sourceType === "sale") query.set("onSale", "true");
  if (sourceType === "featured") query.set("isFeatured", "true");
  if (sourceType === "tag") query.set("tag", productTags[0]!);
  if (minPrice !== null) query.set("minPrice", String(minPrice));
  if (maxPrice !== null) query.set("maxPrice", String(maxPrice));
  if (inStockOnly) query.set("inStockOnly", "true");
  return `/api/products?${query}`;
};
