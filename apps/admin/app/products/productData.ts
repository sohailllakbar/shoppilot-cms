import type { Product, ProductAttributeValue, ProductOption, ProductVariant, ProductVariantOptionValue } from "./types";
import { isColourName, type StoreType, say } from "@shoppilot/shared";
import { type Question } from "../components/AskWindow";

export type ProductForm = {
  name: string;
  /** Empty means: make it from the name. */
  slug: string;
  category: string;
  price: string;
  discountPrice: string;
  stock: string;
  /** Empty means: make one. */
  sku: string;
  shortDescription: string;
  description: string;
  images: string[];
  options: ProductOption[];
  /** Whether each size and colour has its own number in stock. */
  countEach: boolean;
  variants: ProductVariant[];
  attributes: ProductAttributeValue[];
  goesWith: Array<Pick<Product, "_id" | "name" | "images" | "isActive">>;
  photoStory: Array<{ image: string; title: string; text: string }>;
  beforeAfter: { before: string; after: string; note: string } | null;
  /** The number of letters as it is typed. */
  personalText: { label: string; hint: string; maxLength: string; isRequired: boolean } | null;
  /** The days as they are typed, or null for something that does not run out. */
  lastsDays: string | null;
  tags: string;
  saleLabel: string;
  metaTitle: string;
  metaDescription: string;
  isFeatured: boolean;
  isActive: boolean;
};

/** The API accepts no more than this. */
export const maxTogether = 8;
export const maxPhotoRows = 4;
/** The API accepts this many at most. */
export const maxVariants = 300;

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const splitList = (value: string) =>
  value
    .split(/[,،\n]/)
    .map((item) => item.trim())
    .filter(Boolean);

export const isSizeOption = (option: ProductOption) => option.key === "size" || /\bsizes?\b/i.test(option.name);
export const isColorOption = (option: ProductOption) => option.type === "color" || option.key === "color" || isColourName(option.name);

type Kind = "size" | "color" | "other";

export const newOption = (kind: Kind, name = ""): ProductOption => ({
  id: kind === "other" ? `option-${Date.now().toString(36)}` : kind,
  name: name || (kind === "size" ? "Size" : say("Colour")),
  key: kind === "other" ? slugify(name) || "option" : kind,
  type: kind === "color" ? "color" : "button",
  required: true,
  showOnStorefront: true,
  supportLabel: "",
  supportUrl: "",
  order: 0,
  choices: [],
  source: "custom"
});

/** A choice by its name: "Shade" gets dots and photos like a colour, "Bottle size" counts as a size. */
export const namedOption = (name: string) => newOption(/\bsizes?\b/i.test(name) ? "size" : isColourName(name) ? "color" : "other", name);

/** "Ring sizes, metals and stock", for the heading above the choices. */
export const choicesTitle = ({ size, color }: StoreType) => {
  const words = [size?.plural, color?.plural].filter((word): word is string => Boolean(word)).map((word, index) => (index ? word.toLowerCase() : word));
  return words.length ? `${words.join(", ")} and stock` : "Stock";
};

/** Gives an option these choices. A choice that was there already keeps its id, so its stock and photo stay. */
export const withChoices = (option: ProductOption, labels: string[]): ProductOption => {
  const existing = new Map(option.choices.map((choice) => [choice.label.toLowerCase(), choice]));
  const wanted = labels.filter((label, index) => labels.findIndex((other) => other.toLowerCase() === label.toLowerCase()) === index);
  const used = new Set(wanted.flatMap((label) => existing.get(label.toLowerCase())?.id ?? []));
  const choices = wanted.map((label, order) => {
    const current = existing.get(label.toLowerCase());
    if (current) return { ...current, order };
    // Names with no Latin letters all give the same id, so a number is added.
    const base = slugify(label) || "option";
    let id = base;
    for (let number = 2; used.has(id); number += 1) id = `${base}-${number}`;
    used.add(id);
    return { id, label, value: id, colorHex: "", image: "", order, enabled: true };
  });
  return { ...option, choices };
};

const combinationsOf = (options: ProductOption[]) =>
  options
    .filter((option) => option.showOnStorefront !== false && option.choices.some((choice) => choice.enabled !== false))
    .reduce<ProductVariantOptionValue[][]>(
      (rows, option) =>
        rows.flatMap((row) =>
          option.choices.filter((choice) => choice.enabled !== false).map((choice) => [...row, { optionId: option.id, optionLabel: option.name, valueId: choice.id, valueLabel: choice.label }])
        ),
      [[]]
    )
    .filter((row) => row.length > 0);

export const countCombinations = (options: ProductOption[]) => combinationsOf(options).length;

const signatureOf = (values: ProductVariantOptionValue[]) =>
  values
    .map((value) => `${value.optionId}:${value.valueId}`)
    .sort()
    .join("|");

const includesAll = (outer: ProductVariantOptionValue[], inner: ProductVariantOptionValue[]) => inner.every((value) => outer.some((other) => other.optionId === value.optionId && other.valueId === value.valueId));

/** The option whose photos differ: a red dress needs its own photo, a size M does not. */
export const photoOptionOf = (options: ProductOption[]) => {
  const shown = options.filter((option) => option.showOnStorefront !== false && option.choices.length > 0);
  return shown.find(isColorOption) ?? shown.find((option) => !isSizeOption(option));
};

/**
 * One row for each size and colour together. What was typed before is kept. When a colour is added to a
 * product that had sizes only, the pieces go to the first colour; when it is removed they are added up again.
 */
export const syncVariants = (options: ProductOption[], current: ProductVariant[]): ProductVariant[] => {
  const bySignature = new Map(current.map((variant) => [variant.optionSignature, variant]));
  const photoOption = photoOptionOf(options);
  const moved = new Set<string>();

  return combinationsOf(options).map((optionValues) => {
    const optionSignature = signatureOf(optionValues);
    const title = optionValues.map((value) => value.valueLabel).join(" / ");
    const same = bySignature.get(optionSignature);
    if (same) return { ...same, title, optionValues };

    const smaller = current.find((variant) => includesAll(optionValues, variant.optionValues));
    const larger = current.filter((variant) => includesAll(variant.optionValues, optionValues));
    let stock = larger.reduce((sum, variant) => sum + variant.stock, 0);
    if (smaller && !moved.has(smaller.optionSignature)) {
      moved.add(smaller.optionSignature);
      stock = smaller.stock;
    }
    const from = smaller ?? larger[0];
    const photoValue = optionValues.find((value) => value.optionId === photoOption?.id);
    const image = photoValue ? current.find((variant) => variant.image && includesAll(variant.optionValues, [photoValue]))?.image : from?.image;

    return {
      id: `variant-${optionValues.map((value) => value.valueId).join("-")}`.slice(0, 80).replace(/[-_]+$/, ""),
      title,
      optionSignature,
      optionValues,
      sku: "",
      price: from?.price ?? null,
      discountPrice: from?.discountPrice ?? null,
      stock,
      image: image ?? "",
      enabled: true
    };
  });
};

export const emptyProductForm = (): ProductForm => ({
  name: "",
  slug: "",
  category: "",
  price: "",
  discountPrice: "",
  stock: "",
  sku: "",
  shortDescription: "",
  description: "",
  images: [],
  options: [],
  countEach: true,
  variants: [],
  attributes: [],
  goesWith: [],
  photoStory: [],
  beforeAfter: null,
  personalText: null,
  lastsDays: null,
  tags: "",
  saleLabel: "",
  metaTitle: "",
  metaDescription: "",
  isFeatured: false,
  isActive: true
});

/** The product with the prices its owner typed, which are the ones to edit. A running sale is left out of it. */
export const withOwnPrices = (product: Product): Product => {
  if (!product.sale) return product;
  const own = new Map(product.sale.variants.map((variant) => [variant.id, variant.discountPrice]));
  return { ...product, sale: null, discountPrice: product.sale.discountPrice, variants: product.variants?.map((variant) => ({ ...variant, discountPrice: own.get(variant.id) ?? null })) };
};

export const formFromProduct = (shown: Product): ProductForm => {
  const product = withOwnPrices(shown);
  const saved = [...(product.options ?? [])].sort((first, second) => first.order - second.order);
  // Older products have only names of sizes and colours. They become the same kind of choices.
  if (product.sizes.length && !saved.some(isSizeOption)) saved.unshift(withChoices(newOption("size"), product.sizes));
  if (product.colors.length && !saved.some(isColorOption)) saved.push(withChoices(newOption("color"), product.colors));
  const variants = product.variants ?? [];
  return {
    name: product.name,
    slug: product.slug,
    category: typeof product.category === "string" ? product.category : product.category?._id ?? "",
    price: String(product.price),
    discountPrice: product.discountPrice === null || product.discountPrice === undefined ? "" : String(product.discountPrice),
    stock: String(product.stock),
    sku: product.sku,
    shortDescription: product.shortDescription ?? "",
    description: product.description ?? "",
    images: product.images,
    // With rows of stock, the choices must stay as they were saved, or the rows would no longer fit.
    options: variants.length ? [...(product.options ?? [])].sort((first, second) => first.order - second.order) : saved,
    countEach: saved.length ? variants.length > 0 : true,
    variants,
    attributes: product.attributes ?? [],
    goesWith: (product.goesWith ?? []).map((item) => (typeof item === "string" ? { _id: item, name: "A product of yours", images: [], isActive: true } : item)),
    photoStory: product.photoStory ?? [],
    beforeAfter: product.beforeAfter ?? null,
    personalText: product.personalText ? { ...product.personalText, maxLength: String(product.personalText.maxLength) } : null,
    lastsDays: product.lastsDays ? String(product.lastsDays) : null,
    tags: product.tags.join(", "),
    saleLabel: product.saleLabel ?? "",
    metaTitle: product.metaTitle ?? "",
    metaDescription: product.metaDescription ?? "",
    isFeatured: product.isFeatured,
    isActive: product.isActive
  };
};

export type Problem = { field: "name" | "category" | "price" | "discountPrice" | "stock" | "options" | "images" | "extras"; message: string };

const isAmount = (value: string) => value.trim() !== "" && Number.isFinite(Number(value)) && Number(value) >= 0;

export const usesRows = (form: ProductForm) => form.countEach && countCombinations(form.options) > 0;

/** The first thing to correct, in the order of the form. */
export const findProblem = (form: ProductForm): Problem | null => {
  if (form.images.some((url) => !/^https?:\/\//i.test(url))) return { field: "images", message: "One photo does not work. Please remove it and add it again." };
  if (form.name.trim().length < 2) return { field: "name", message: "Please write the name of the product." };
  if (!form.category) return { field: "category", message: "Please choose a category." };
  if (!isAmount(form.price)) return { field: "price", message: "Please write the price." };
  if (form.discountPrice.trim() && !isAmount(form.discountPrice)) return { field: "discountPrice", message: "Please check the sale price." };
  if (form.discountPrice.trim() && Number(form.discountPrice) >= Number(form.price)) return { field: "discountPrice", message: "The sale price must be lower than the normal price." };
  if (usesRows(form)) {
    if (!form.variants.some((variant) => variant.enabled)) return { field: "options", message: "Please leave at least one of the choices for sale." };
    const wrong = form.variants.find((variant) => variant.discountPrice !== null && variant.discountPrice >= (variant.price ?? Number(form.price)));
    if (wrong) return { field: "options", message: `${wrong.title}: the sale price must be lower than the normal price.` };
  } else if (form.stock.trim() && !/^\d+$/.test(form.stock.trim())) return { field: "stock", message: "Please write how many you have, as a whole number." };
  if (form.personalText && !form.personalText.label.trim()) return { field: "extras", message: "Please say what the buyer writes, for example: Engraving." };
  const letters = Number(form.personalText?.maxLength ?? 1);
  if (!Number.isInteger(letters) || letters < 1 || letters > 200) return { field: "extras", message: "Please write how many letters fit, from 1 to 200." };
  const days = Number(form.lastsDays ?? 1);
  if (!Number.isInteger(days) || days < 1 || days > 365) return { field: "extras", message: "Please write how many days one lasts, from 1 to 365." };
  if (form.beforeAfter && Boolean(form.beforeAfter.before) !== Boolean(form.beforeAfter.after)) return { field: "extras", message: "Before and after needs two photos. Please add the other one." };
  if (form.photoStory.some((row) => !row.image && (row.title.trim() || row.text.trim()))) return { field: "extras", message: "One text has no photo yet. Please add the photo." };
  return null;
};

const randomPart = () => Math.random().toString(36).slice(2, 6).padEnd(4, "0");

export const newSlug = (name: string) => slugify(name).slice(0, 160).replace(/-+$/, "") || `product-${randomPart()}`;
/** For when the first web address is taken by another product. */
export const otherSlug = (name: string) => `${newSlug(name)}-${randomPart()}`;
const newCode = (name: string) => `${slugify(name).slice(0, 16).replace(/-+$/, "") || "item"}-${randomPart()}`.toUpperCase();

export const productPayload = (form: ProductForm) => {
  const sku = form.sku.trim() || newCode(form.name);
  const options = form.options.filter((option) => option.name.trim() && option.choices.length).map((option, order) => ({ ...option, name: option.name.trim(), order }));
  const labels = (matches: (option: ProductOption) => boolean) => options.find(matches)?.choices.filter((choice) => choice.enabled !== false).map((choice) => choice.label) ?? [];
  const variants = usesRows(form) ? form.variants.map((variant) => ({ ...variant, sku: variant.sku.trim() || `${sku}-${variant.optionValues.map((value) => value.valueId).join("-")}`.toUpperCase().slice(0, 120) })) : [];

  return {
    name: form.name.trim(),
    slug: form.slug.trim() || newSlug(form.name),
    category: form.category,
    price: Number(form.price),
    discountPrice: form.discountPrice.trim() ? Number(form.discountPrice) : null,
    // The total is what lists and filters look at.
    stock: variants.length ? variants.reduce((sum, variant) => sum + (variant.enabled ? variant.stock : 0), 0) : Number(form.stock || 0),
    sku,
    shortDescription: form.shortDescription,
    description: form.description,
    images: form.images,
    sizes: labels(isSizeOption),
    colors: labels((option) => isColorOption(option) && !isSizeOption(option)),
    options,
    variants,
    attributes: form.attributes.filter((attribute) => attribute.label.trim() && (attribute.type === "measurement" || (attribute.value !== null && attribute.value !== undefined && attribute.value !== ""))).map((attribute, order) => ({ ...attribute, order })),
    goesWith: form.goesWith.map(({ _id }) => _id),
    photoStory: form.photoStory.filter((row) => row.image),
    beforeAfter: form.beforeAfter?.before && form.beforeAfter.after ? form.beforeAfter : null,
    personalText: form.personalText ? { ...form.personalText, label: form.personalText.label.trim(), maxLength: Number(form.personalText.maxLength) } : null,
    lastsDays: form.lastsDays === null ? null : Number(form.lastsDays),
    tags: splitList(form.tags),
    saleLabel: form.saleLabel,
    metaTitle: form.metaTitle,
    metaDescription: form.metaDescription,
    isFeatured: form.isFeatured,
    isActive: form.isActive
  };
};

const stockFields = ["stock", "sizes", "colors", "options", "variants"] as const;

/**
 * For saving changes. Someone may buy a piece while the owner has the page open, so the numbers in stock
 * are sent only when the owner changed them. Otherwise a new description would bring sold pieces back.
 */
export const changesPayload = (form: ProductForm, product: Product): Partial<ReturnType<typeof productPayload>> => {
  const payload: Partial<ReturnType<typeof productPayload>> = productPayload(form);
  const before = productPayload(formFromProduct(product));
  if (stockFields.every((field) => JSON.stringify(payload[field]) === JSON.stringify(before[field]))) for (const field of stockFields) delete payload[field];
  return payload;
};

/** The price after it goes so many percent up or down. The same as `movedPrice` in the API, which saves it. */
export const movedPrice = (price: number, percent: number) => {
  const cents = Math.round((Math.round(price * 100) * (100 + percent)) / 100);
  return Number.isInteger(price) && price >= 100 ? Math.round(cents / 100) : cents / 100;
};

export const deleteSeveralQuestion = (names: string[]): Question => ({
  title: names.length === 1 ? `Delete "${names[0]}"?` : `Delete ${names.length} products?`,
  text: `${names.length > 1 ? `${names.slice(0, 5).join(", ")}${names.length > 5 ? ` and ${names.length - 5} more` : ""}.\n\n` : ""}They are gone from your store, and you cannot undo this. Old orders keep them. To take them out of the store for some time, choose "Hide" instead.`,
  yes: "Delete",
  danger: true
});

export const deleteProductQuestion = (name: string): Question => ({
  title: `Delete "${name}"?`,
  text: "It is gone from your store, and you cannot undo this. Old orders keep it. To hide it for some time, turn off \"Show this product in the store\" instead.",
  yes: "Delete",
  danger: true
});
