import type { QueryFilter, SortOrder } from "mongoose";
import { BannerModel, type Banner } from "../models/banner.model.js";
import { CategoryModel } from "../models/category.model.js";
import { ProductModel } from "../models/product.model.js";
import { ApiError } from "../utils/api-error.js";
import { escapeRegex } from "../utils/search.js";
import type {
  CreateBannerInput,
  ListActiveBannersQuery,
  ListBannersQuery,
  UpdateBannerInput,
  UpdateBannerStatusInput
} from "../validations/banner.validation.js";
import { withStoreDays } from "./storeDays.service.js";

const populateBannerRelations = [
  { path: "linkedProduct", select: "name slug images price discountPrice isActive" },
  { path: "linkedCategory", select: "name slug image isActive" }
];

const buildBannerFilter = (query: ListBannersQuery): QueryFilter<Banner> => {
  const filter: QueryFilter<Banner> = {};

  if (query.type) {
    filter.type = query.type;
  }

  if (query.position) {
    filter.position = query.position;
  }

  if (typeof query.isActive === "boolean") {
    filter.isActive = query.isActive;
  }

  if (query.search) {
    const searchPattern = new RegExp(escapeRegex(query.search), "i");

    filter.$or = [
      { title: searchPattern },
      { subtitle: searchPattern },
      { description: searchPattern },
      { type: searchPattern },
      { position: searchPattern }
    ];
  }

  return filter;
};

const buildBannerSort = (query: ListBannersQuery): Record<string, SortOrder> => {
  const direction: SortOrder = query.sortOrder === "asc" ? 1 : -1;

  if (query.sortBy === "sortOrder") {
    return { sortOrder: direction, createdAt: -1 };
  }

  return { sortOrder: 1, [query.sortBy]: direction };
};

const buildActiveBannerFilter = (query: ListActiveBannersQuery): QueryFilter<Banner> => {
  const now = new Date();
  const filter: QueryFilter<Banner> = {
    isActive: true,
    $and: [
      { $or: [{ startDate: null }, { startDate: { $lte: now } }] },
      { $or: [{ endDate: null }, { endDate: { $gte: now } }] }
    ]
  };

  if (query.type) {
    filter.type = query.type;
  }

  if (query.position) {
    filter.position = query.position;
  }

  if (query.page) {
    filter.page = query.page;
  }

  return filter;
};

const ensureLinkedRecordsExist = async (input: {
  linkedProduct?: string | null;
  linkedCategory?: string | null;
}) => {
  const [productExists, categoryExists] = await Promise.all([
    input.linkedProduct ? ProductModel.exists({ _id: input.linkedProduct }) : Promise.resolve(true),
    input.linkedCategory ? CategoryModel.exists({ _id: input.linkedCategory }) : Promise.resolve(true)
  ]);

  if (!productExists) {
    throw new ApiError(404, "Product not found");
  }

  if (!categoryExists) {
    throw new ApiError(404, "Category not found");
  }
};

export const createBanner = async (input: CreateBannerInput, userId: string) => {
  await ensureLinkedRecordsExist(input);

  return BannerModel.create({
    ...(await withStoreDays(input)),
    createdBy: userId,
    updatedBy: userId
  });
};

export const listBanners = async (query: ListBannersQuery) => {
  const filter = buildBannerFilter(query);
  const skip = (query.page - 1) * query.limit;

  const [banners, total] = await Promise.all([
    BannerModel.find(filter)
      .populate(populateBannerRelations)
      .sort(buildBannerSort(query))
      .skip(skip)
      .limit(query.limit),
    BannerModel.countDocuments(filter)
  ]);

  return {
    banners,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  };
};

export const listActiveBanners = async (query: ListActiveBannersQuery) => {
  const banners = await BannerModel.find(buildActiveBannerFilter(query))
    .populate(populateBannerRelations)
    .sort({ sortOrder: 1, createdAt: -1 });

  return { banners };
};

export const getBannerById = async (id: string) => {
  const banner = await BannerModel.findById(id).populate(populateBannerRelations);

  if (!banner) {
    throw new ApiError(404, "Banner not found");
  }

  return banner;
};

export const updateBanner = async (id: string, input: UpdateBannerInput, userId: string) => {
  const banner = await BannerModel.findById(id);

  if (!banner) {
    throw new ApiError(404, "Banner not found");
  }

  await ensureLinkedRecordsExist({
    linkedProduct: input.linkedProduct,
    linkedCategory: input.linkedCategory
  });

  const updatedBanner = await BannerModel.findByIdAndUpdate(
    id,
    {
      ...(await withStoreDays(input)),
      updatedBy: userId
    },
    {
      returnDocument: "after",
      runValidators: true
    }
  ).populate(populateBannerRelations);

  if (!updatedBanner) {
    throw new ApiError(404, "Banner not found");
  }

  return updatedBanner;
};

export const updateBannerStatus = async (id: string, input: UpdateBannerStatusInput, userId: string) => {
  const banner = await BannerModel.findByIdAndUpdate(
    id,
    {
      isActive: input.isActive,
      updatedBy: userId
    },
    {
      returnDocument: "after",
      runValidators: true
    }
  ).populate(populateBannerRelations);

  if (!banner) {
    throw new ApiError(404, "Banner not found");
  }

  return banner;
};

export const deleteBanner = async (id: string) => {
  const banner = await BannerModel.findByIdAndDelete(id);

  if (!banner) {
    throw new ApiError(404, "Banner not found");
  }
};
