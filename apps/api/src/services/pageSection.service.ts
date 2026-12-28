import type { QueryFilter, SortOrder } from "mongoose";
import { BannerModel } from "../models/banner.model.js";
import { CategoryModel } from "../models/category.model.js";
import { PageSectionModel, type PageSection } from "../models/pageSection.model.js";
import { ProductModel, type Product } from "../models/product.model.js";
import { ApiError } from "../utils/api-error.js";
import { onSaleFilter } from "../utils/catalog-filters.js";
import { productTabsSettingsSchema } from "../validations/pageSection.validation.js";
import type {
  CreatePageSectionInput,
  ListActivePageSectionsQuery,
  ListPageSectionsQuery,
  ReorderPageSectionsInput,
  UpdatePageSectionInput,
  UpdatePageSectionStatusInput
} from "../validations/pageSection.validation.js";

const populateSectionRelations = [
  { path: "linkedCategory", select: "name slug image isActive" },
  { path: "linkedProducts", select: "name slug images price discountPrice stock isActive isFeatured saleLabel shortDescription category" },
  { path: "linkedBanner", select: "title subtitle description image mobileImage buttonText buttonLink secondaryButtonText secondaryButtonLink isActive" }
];

// The products of a public section are looked up on their own, live ones only.
const publicRelations = populateSectionRelations.filter(({ path }) => path !== "linkedProducts");

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildFilter = (query: ListPageSectionsQuery): QueryFilter<PageSection> => {
  const filter: QueryFilter<PageSection> = {};
  if (query.pageKey) filter.pageKey = query.pageKey.toLowerCase();
  if (query.type) filter.type = query.type;
  if (typeof query.isActive === "boolean") filter.isActive = query.isActive;
  if (query.search) {
    const searchPattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [{ title: searchPattern }, { subtitle: searchPattern }, { description: searchPattern }];
  }
  return filter;
};

const buildSort = (query: ListPageSectionsQuery): Record<string, SortOrder> => {
  const direction: SortOrder = query.sortOrder === "asc" ? 1 : -1;
  if (query.sortBy === "sortOrder") return { sortOrder: direction, createdAt: -1 };
  return { sortOrder: 1, [query.sortBy]: direction };
};

const ensureLinkedRecordsExist = async (input: {
  linkedCategory?: string | null;
  linkedProducts?: string[];
  linkedBanner?: string | null;
}) => {
  const [categoryExists, productCount, bannerExists] = await Promise.all([
    input.linkedCategory ? CategoryModel.exists({ _id: input.linkedCategory }) : Promise.resolve(true),
    input.linkedProducts?.length ? ProductModel.countDocuments({ _id: { $in: input.linkedProducts } }) : Promise.resolve(0),
    input.linkedBanner ? BannerModel.exists({ _id: input.linkedBanner }) : Promise.resolve(true)
  ]);

  if (!categoryExists) throw new ApiError(404, "Linked category not found");
  if (input.linkedProducts?.length && productCount !== input.linkedProducts.length) throw new ApiError(404, "One or more linked products were not found");
  if (!bannerExists) throw new ApiError(404, "Linked banner not found");
};

export const createPageSection = async (input: CreatePageSectionInput, userId: string) => {
  await ensureLinkedRecordsExist(input);
  return PageSectionModel.create({ ...input, pageKey: input.pageKey.toLowerCase(), createdBy: userId, updatedBy: userId });
};

export const listPageSections = async (query: ListPageSectionsQuery) => {
  const filter = buildFilter(query);
  const skip = (query.page - 1) * query.limit;
  const [sections, total] = await Promise.all([
    PageSectionModel.find(filter).populate(populateSectionRelations).sort(buildSort(query)).skip(skip).limit(query.limit),
    PageSectionModel.countDocuments(filter)
  ]);

  return {
    sections,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  };
};

// What a product card and its size picker need.
const cardFields = "name slug images price discountPrice stock isActive isFeatured saleLabel shortDescription category sizes colors options variants personalText attributes";

const liveProducts = async (filter: QueryFilter<Product>, limit: number, sort: Record<string, SortOrder> = { isFeatured: -1, createdAt: -1 }) => {
  const products = await ProductModel.find({ ...filter, isActive: true }).select(cardFields).populate("category", "name slug").sort(sort).limit(limit);
  // A card shows one short fact, such as the metal. A list of ingredients would only make the page heavy.
  for (const product of products) product.set("attributes", product.attributes.filter((fact) => fact.type !== "textarea"));
  return products;
};

/** The live products a section shows. Newest and featured ones are not here: the home page already has those. */
const productsOf = async (section: PageSection): Promise<unknown[]> => {
  if (section.linkedProducts.length) {
    const ids = section.linkedProducts.map(String);
    const products = await liveProducts({ _id: { $in: ids } }, ids.length);
    // In the order the owner chose.
    return products.sort((first, second) => ids.indexOf(String(first._id)) - ids.indexOf(String(second._id)));
  }
  if (section.type !== "product_grid") return [];
  const { productsPerRow, carouselRows } = (section.settings ?? {}) as Record<string, unknown>;
  const limit = Math.min(36, Math.max(1, (Number(productsPerRow) || 10) * (Number(carouselRows) || 2)));
  if (section.dataSource === "sale_products") return liveProducts(onSaleFilter(), limit);
  if (section.dataSource === "category_products" && section.linkedCategory) return liveProducts({ category: section.linkedCategory._id }, limit);
  return [];
};

const tabProductLimit = 8;

const tabsOf = async (section: PageSection) => {
  const settings = productTabsSettingsSchema.safeParse(section.settings);
  if (!settings.success) return [];
  const tabs = await Promise.all(
    settings.data.tabs.map(async ({ label, source, category }) => {
      const filters: Record<typeof source, QueryFilter<Product>> = {
        latest_products: {},
        featured_products: { isFeatured: true },
        sale_products: onSaleFilter(),
        category_products: { category }
      };
      const [products, shownCategory] = await Promise.all([
        liveProducts(filters[source], tabProductLimit, source === "latest_products" ? { createdAt: -1 } : undefined),
        source === "category_products" ? CategoryModel.findOne({ _id: category, isActive: true }).select("slug") : null
      ]);
      return { label, source, categorySlug: shownCategory?.slug ?? "", products };
    })
  );
  // An empty tab is a dead end for a shopper.
  return tabs.filter((tab) => tab.products.length);
};

/** A section as shoppers get it, with the live products that stand in it. */
export const withProducts = async (section: PageSection) => {
  const [linkedProducts, tabs] = await Promise.all([productsOf(section), section.type === "product_tabs" ? tabsOf(section) : undefined]);
  return { ...section, linkedProducts, ...(tabs ? { tabs } : {}) };
};

export const listActivePageSections = async (query: ListActivePageSectionsQuery) => {
  const pageKey = query.pageKey.toLowerCase();
  const [saved, savedTypes] = await Promise.all([
    PageSectionModel.find({ pageKey, isActive: true }).populate(publicRelations).sort({ sortOrder: 1, createdAt: -1 }),
    PageSectionModel.distinct("type", { pageKey })
  ]);
  const sections = await Promise.all(saved.map((document) => withProducts(document.toObject())));
  // savedTypes includes hidden sections, so the storefront knows not to show its standard one instead.
  return { sections, savedTypes };
};

export const getPageSectionById = async (id: string) => {
  const section = await PageSectionModel.findById(id).populate(populateSectionRelations);
  if (!section) throw new ApiError(404, "Page section not found");
  return section;
};

export const updatePageSection = async (id: string, input: UpdatePageSectionInput, userId: string) => {
  await ensureLinkedRecordsExist(input);
  const payload = { ...input, ...(input.pageKey ? { pageKey: input.pageKey.toLowerCase() } : {}), updatedBy: userId };
  const section = await PageSectionModel.findByIdAndUpdate(id, payload, { new: true, runValidators: true }).populate(populateSectionRelations);
  if (!section) throw new ApiError(404, "Page section not found");
  return section;
};

export const updatePageSectionStatus = async (id: string, input: UpdatePageSectionStatusInput, userId: string) => {
  const section = await PageSectionModel.findByIdAndUpdate(id, { isActive: input.isActive, updatedBy: userId }, { new: true, runValidators: true }).populate(populateSectionRelations);
  if (!section) throw new ApiError(404, "Page section not found");
  return section;
};

/** Puts the sections of one page in the order given. A section that is not named keeps its place number. */
export const reorderPageSections = async ({ pageKey, ids }: ReorderPageSectionsInput, userId: string) => {
  const known = await PageSectionModel.countDocuments({ _id: { $in: ids }, pageKey });
  if (known !== ids.length) throw new ApiError(404, "One of these sections was not found. Please reload the page.");

  await Promise.all(ids.map((id, index) => PageSectionModel.findByIdAndUpdate(id, { sortOrder: (index + 1) * 10, updatedBy: userId })));
  return PageSectionModel.find({ pageKey }).sort({ sortOrder: 1, createdAt: -1 });
};

export const deletePageSection = async (id: string) => {
  const section = await PageSectionModel.findByIdAndDelete(id);
  if (!section) throw new ApiError(404, "Page section not found");
};
