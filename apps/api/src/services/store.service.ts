import { randomBytes } from "node:crypto";
import type { FilterQuery } from "mongoose";
import { tenantContextStorage } from "../context/tenant-context.js";
import { ProductModel } from "../models/product.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { StoreModel, type Store } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { ApiError } from "../utils/api-error.js";
import { getOrderSummary } from "./order.service.js";
import type {
  CreateStoreAdminInput,
  CreateStoreInput,
  DeleteStoreInput,
  ListStoresQuery,
  UpdateStoreInput
} from "../validators/store.validation.js";

const generateTemporaryPassword = () => randomBytes(9).toString("base64url");

const runAsStore = <TResult>(storeId: string, task: () => Promise<TResult>) =>
  tenantContextStorage.run(
    { storeId, role: null, userId: null, isPlatformAdmin: false },
    task
  );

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

export const updateStore = async (id: string, input: UpdateStoreInput) => {
  // slug is intentionally not editable here — changing it would break the
  // client's existing subdomain and any links already handed out for it.
  const store = await StoreModel.findByIdAndUpdate(
    id,
    { $set: input },
    { new: true, runValidators: true }
  );

  if (!store) {
    throw new ApiError(404, "Store not found");
  }

  return store;
};

export const deleteStore = async (id: string, input: DeleteStoreInput) => {
  const store = await StoreModel.findById(id);

  if (!store) {
    throw new ApiError(404, "Store not found");
  }

  if (input.confirmSlug !== store.slug) {
    throw new ApiError(400, "Confirmation slug does not match this store");
  }

  // Deliberately does not cascade-delete the store's catalog/orders/customers:
  // once the Store record is gone, subdomain resolution can never reach that
  // slug again and authenticate() has nothing to check status against, so any
  // remaining tenant-scoped data becomes inert rather than needing a slow,
  // risky purge across every collection in this same request.
  await SettingsModel.deleteMany({ storeId: store._id }).setOptions({ skipTenantScope: true });
  await StoreModel.deleteOne({ _id: store._id });
};

export const getStoreOverview = async (id: string) => {
  const store = await StoreModel.findById(id);

  if (!store) {
    throw new ApiError(404, "Store not found");
  }

  const [orderSummary, productCount, customerCount, admins] = await runAsStore(id, () =>
    Promise.all([
      getOrderSummary(),
      ProductModel.countDocuments(),
      UserModel.countDocuments({ role: "customer" }),
      UserModel.find({ role: { $in: ["super_admin", "store_admin"] } })
        .select("name email isActive lastLoginAt createdAt")
        .sort({ createdAt: 1 })
    ])
  );

  return {
    store,
    overview: { orderSummary, productCount, customerCount },
    admins
  };
};

export const resetStoreAdminPassword = async (storeId: string, adminUserId: string) => {
  const newPassword = generateTemporaryPassword();

  const admin = await runAsStore(storeId, async () => {
    const found = await UserModel.findOne({ _id: adminUserId, role: { $in: ["super_admin", "store_admin"] } });

    if (!found) {
      return null;
    }

    found.password = newPassword;
    await found.save();
    return found;
  });

  if (!admin) {
    throw new ApiError(404, "Store admin not found");
  }

  return { admin: admin.toSafeUser(), newPassword };
};
