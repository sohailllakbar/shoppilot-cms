import type { FilterQuery } from "mongoose";
import { StoreModel, type Store } from "../models/store.model.js";
import { ApiError } from "../utils/api-error.js";
import type { CreateStoreInput, ListStoresQuery } from "../validators/store.validation.js";

export const createStore = async (input: CreateStoreInput) => {
  const existingStore = await StoreModel.exists({ slug: input.slug });

  if (existingStore) {
    throw new ApiError(409, "Store slug already exists");
  }

  return StoreModel.create({
    name: input.name,
    slug: input.slug,
    plan: input.plan,
    status: "pending"
  });
};

const buildStoreFilter = (query: ListStoresQuery): FilterQuery<Store> => {
  const filter: FilterQuery<Store> = {};

  if (query.search) {
    const searchPattern = new RegExp(query.search, "i");

    filter.$or = [{ name: searchPattern }, { slug: searchPattern }];
  }

  if (query.status) {
    filter.status = query.status;
  }

  return filter;
};

export const listStores = async (query: ListStoresQuery) => {
  const filter = buildStoreFilter(query);
  const skip = (query.page - 1) * query.limit;

  const [items, total] = await Promise.all([
    StoreModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    StoreModel.countDocuments(filter)
  ]);

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  };
};

export const getStoreBySlug = async (slug: string) => {
  const store = await StoreModel.findOne({ slug });

  if (!store) {
    throw new ApiError(404, "Store not found");
  }

  return store;
};
