import type { QueryFilter, SortOrder } from "mongoose";
import { NavigationItemModel, type NavigationItem } from "../models/navigation.model.js";
import { ApiError } from "../utils/api-error.js";
import type {
  CreateNavigationItemInput,
  ListActiveNavigationQuery,
  ListNavigationItemsQuery,
  UpdateNavigationItemInput,
  UpdateNavigationItemStatusInput
} from "../validations/navigation.validation.js";

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildFilter = (query: ListNavigationItemsQuery): QueryFilter<NavigationItem> => {
  const filter: QueryFilter<NavigationItem> = {};
  if (query.location) filter.location = query.location;
  if (typeof query.isActive === "boolean") filter.isActive = query.isActive;
  if (query.parentId) filter.parentId = query.parentId;
  if (query.search) {
    const searchPattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [{ label: searchPattern }, { linkValue: searchPattern }];
  }
  return filter;
};

const buildSort = (query: ListNavigationItemsQuery): Record<string, SortOrder> => {
  const direction: SortOrder = query.sortOrder === "asc" ? 1 : -1;
  if (query.sortBy === "sortOrder") return { sortOrder: direction, createdAt: -1 };
  return { sortOrder: 1, [query.sortBy]: direction };
};

const ensureParentExists = async (parentId?: string | null) => {
  if (!parentId) return;
  const parent = await NavigationItemModel.exists({ _id: parentId });
  if (!parent) throw new ApiError(404, "Parent navigation item not found");
};

export const createNavigationItem = async (input: CreateNavigationItemInput, userId: string) => {
  await ensureParentExists(input.parentId);
  return NavigationItemModel.create({ ...input, createdBy: userId, updatedBy: userId });
};

export const listNavigationItems = async (query: ListNavigationItemsQuery) => {
  const filter = buildFilter(query);
  const skip = (query.page - 1) * query.limit;
  const [navigationItems, total] = await Promise.all([
    NavigationItemModel.find(filter).sort(buildSort(query)).skip(skip).limit(query.limit),
    NavigationItemModel.countDocuments(filter)
  ]);

  return {
    navigationItems,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  };
};

export const listActiveNavigationItems = async (query: ListActiveNavigationQuery) => {
  const navigationItems = await NavigationItemModel.find({ location: query.location, isActive: true }).sort({ sortOrder: 1, createdAt: -1 });
  return { navigationItems };
};

export const getNavigationItemById = async (id: string) => {
  const navigationItem = await NavigationItemModel.findById(id);
  if (!navigationItem) throw new ApiError(404, "Navigation item not found");
  return navigationItem;
};

export const updateNavigationItem = async (id: string, input: UpdateNavigationItemInput, userId: string) => {
  await ensureParentExists(input.parentId);
  if (input.parentId === id) throw new ApiError(400, "Navigation item cannot be its own parent");
  const navigationItem = await NavigationItemModel.findByIdAndUpdate(id, { ...input, updatedBy: userId }, { returnDocument: "after", runValidators: true });
  if (!navigationItem) throw new ApiError(404, "Navigation item not found");
  return navigationItem;
};

export const updateNavigationItemStatus = async (id: string, input: UpdateNavigationItemStatusInput, userId: string) => {
  const navigationItem = await NavigationItemModel.findByIdAndUpdate(id, { isActive: input.isActive, updatedBy: userId }, { returnDocument: "after", runValidators: true });
  if (!navigationItem) throw new ApiError(404, "Navigation item not found");
  return navigationItem;
};

export const deleteNavigationItem = async (id: string) => {
  const childCount = await NavigationItemModel.countDocuments({ parentId: id });
  if (childCount > 0) throw new ApiError(400, "Delete child navigation items first");
  const navigationItem = await NavigationItemModel.findByIdAndDelete(id);
  if (!navigationItem) throw new ApiError(404, "Navigation item not found");
};
