import type { QueryFilter, SortOrder } from "mongoose";
import { BannerModel } from "../models/banner.model.js";
import { CategoryModel } from "../models/category.model.js";
import { PageSectionModel, type PageSection } from "../models/pageSection.model.js";
import { ProductModel } from "../models/product.model.js";
import { ApiError } from "../utils/api-error.js";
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

export const listActivePageSections = async (query: ListActivePageSectionsQuery) => {
  const pageKey = query.pageKey.toLowerCase();
  const [sections, savedTypes] = await Promise.all([
    PageSectionModel.find({ pageKey, isActive: true }).populate(populateSectionRelations).sort({ sortOrder: 1, createdAt: -1 }),
    PageSectionModel.distinct("type", { pageKey })
  ]);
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
