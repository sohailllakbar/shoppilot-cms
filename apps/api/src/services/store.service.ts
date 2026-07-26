import type { FilterQuery } from "mongoose";
import { StoreModel, type Store } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { ApiError } from "../utils/api-error.js";
import type { CreateStoreAdminInput, CreateStoreInput, ListStoresQuery } from "../validators/store.validation.js";

export const createStore = async (input: CreateStoreInput) => {
  const existingStore = await StoreModel.exists({ slug: input.slug });

  if (existingStore) {
    throw new ApiError(409, "Store slug already exists");
  }

  // platform_admin creating a store through the console is itself the approval
  // step today — there's no separate moderation workflow yet, so a store must
  // be immediately reachable rather than stuck at "pending" with no way to
  // activate it.
  return StoreModel.create({
    name: input.name,
    slug: input.slug,
    plan: input.plan,
    status: "active"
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

export const createStoreAdmin = async (storeId: string, input: CreateStoreAdminInput) => {
  const store = await StoreModel.findById(storeId);

  if (!store) {
    throw new ApiError(404, "Store not found");
  }

  // Staff email is globally unique (see the partial unique index on User), so
  // this check intentionally runs outside any store's tenant scope.
  const existingUser = await UserModel.findOne({ email: input.email }).setOptions({ skipTenantScope: true });

  if (existingUser) {
    throw new ApiError(409, "Email is already registered");
  }

  const user = await UserModel.create({
    name: input.name,
    email: input.email,
    password: input.password,
    role: "store_admin",
    storeId: store._id
  });

  return user.toSafeUser();
};
