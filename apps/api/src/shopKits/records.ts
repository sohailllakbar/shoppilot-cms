import type { CreatePageSectionInput } from "../validations/pageSection.validation.js";
import { buttonCorners } from "./heroes.js";
import { slugify } from "./parts.js";
import type { KitProduct, ShopKit } from "./types.js";
import { kitWords } from "./words.js";

const savedAs = { text: "text", choice: "select", choices: "multiSelect", long: "textarea", yes: "boolean" } as const;

/** The answers in the order of the questions, saved the way the product form of the admin saves them. */
const attributesOf = (kit: ShopKit, product: KitProduct) => {
  const answers = product.answers ?? {};
  return Object.entries((kit.words ?? kitWords[kit.type]).facts)
    .filter(([key]) => answers[key] !== undefined)
    .map(([key, [label, kind]], order) => ({ id: `fact-${key}`, key, label, type: savedAs[kind], groupLabel: "", value: answers[key]!, measurement: null, unit: "", showOnStorefront: true, useForVariants: false, order, source: "custom" as const }));
};

/** A product of a kit as it is saved, without its category and the products beside it. */
export const productFields = (kit: ShopKit, product: KitProduct, index: number, sku = "SAMPLE") => {
  const words = kit.words ?? kitWords[kit.type];
  const choicesOf = (names: string[]) => names.map((name, order) => ({ id: slugify(name), label: name, value: slugify(name), order }));
  const options = [
    ...(product.sizes ? [{ id: "size", name: words.size, key: "size", type: "button" as const, order: 0, choices: choicesOf(product.sizes) }] : []),
    ...(product.colors ? [{ id: "color", name: words.color, key: "color", type: "color" as const, order: 1, choices: choicesOf(product.colors.map(([name]) => name)).map((choice, order) => ({ ...choice, colorHex: product.colors![order]![1] })) }] : [])
  ];
  const each = product.stock ?? 6;
  const combinations = options.reduce<Array<Array<{ optionId: string; optionLabel: string; valueId: string; valueLabel: string }>>>(
    (made, option) => made.flatMap((values) => option.choices.map((choice) => [...values, { optionId: option.id, optionLabel: option.name, valueId: choice.id, valueLabel: choice.label }])),
    [[]]
  );
  const variants = options.length
    ? combinations.map((optionValues, position) => {
        const image = product.colors?.find(([name]) => optionValues.some((value) => value.optionId === "color" && value.valueLabel === name))?.[2];
        return {
          id: optionValues.map((value) => value.valueId).join("-"),
          title: optionValues.map((value) => value.valueLabel).join(" / "),
          optionSignature: optionValues.map((value) => `${value.optionId}:${value.valueId}`).sort().join("|"),
          optionValues,
          sku: `${sku}-${index + 1}-${position + 1}`,
          // The largest size is often gone first.
          stock: position === combinations.length - 1 && combinations.length > 3 && index % 3 === 0 ? 0 : each,
          ...(image ? { image } : {})
        };
      })
    : [];

  return {
    name: product.name,
    slug: slugify(product.name),
    price: product.price,
    images: product.images,
    shortDescription: product.short,
    description: product.text,
    tags: product.tags,
    sku: `${sku}-${index + 1}`,
    isFeatured: product.featured === true,
    saleLabel: product.label ?? "",
    attributes: attributesOf(kit, product),
    options,
    variants,
    sizes: product.sizes ?? [],
    colors: product.colors?.map(([name]) => name) ?? [],
    photoStory: product.photoStory ?? [],
    personalText: product.personalText ?? null,
    stock: variants.length ? variants.reduce((sum, variant) => sum + variant.stock, 0) : each
  };
};

/** The same kit with the answers that only a demo may give, such as twelve months of warranty. */
export const forDemo = (kit: ShopKit): ShopKit => ({ ...kit, products: kit.products.map((product) => ({ ...product, answers: { ...kit.demo.answers, ...product.answers } })) });

export const categoryFields = ({ key: _, sizeChart, ...category }: ShopKit["categories"][number], sortOrder: number) => ({
  ...category,
  slug: slugify(category.name),
  sortOrder,
  ...(sizeChart ? { sizeChart: { ...sizeChart, rows: sizeChart.rows.map(([size = "", ...values]) => ({ size, values })) } } : {})
});

export const heroOf = (kit: ShopKit) => kit.hero({ corner: buttonCorners[kit.look], ...kit.colours });

/** The home page, with the ids of the products in place of their names. */
export const homeSections = (kit: ShopKit, idOf: (product: string) => string): Array<Partial<CreatePageSectionInput> & Pick<CreatePageSectionInput, "type" | "pageKey"> & { sortOrder: number }> =>
  kit.home.map((section, index) => {
    const points = section.settings?.points as Array<{ product: string }> | undefined;
    return {
      pageKey: "home",
      ...section,
      ...(section.linkedProducts ? { linkedProducts: section.linkedProducts.map(idOf) } : {}),
      ...(points ? { settings: { ...section.settings, points: points.map((point) => ({ ...point, product: idOf(point.product) })) } } : {}),
      sortOrder: (index + 1) * 10
    };
  });

type MenuLink = { location: "header" | "footer"; label: string; linkType: "custom" | "category" | "collection" | "page"; linkValue: string; sortOrder: number };

/** The menu leads straight to what people look for. The pages stand at the bottom of the shop. */
export const menuLinks = (kit: ShopKit, sale?: { slug: string }): MenuLink[] =>
  [
    { location: "header" as const, label: "New in", linkType: "custom" as const, linkValue: "/products?sort=newest" },
    ...kit.categories.map(({ name }) => ({ location: "header" as const, label: name, linkType: "category" as const, linkValue: slugify(name) })),
    ...(sale ? [{ location: "header" as const, label: "Sale", linkType: "collection" as const, linkValue: sale.slug }] : []),
    ...kit.pages.map(({ title, slug }) => ({ location: "footer" as const, label: title, linkType: "page" as const, linkValue: slug }))
  ].map((link, sortOrder) => ({ ...link, sortOrder }));
