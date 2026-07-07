import type { FilterQuery } from "mongoose";
import { CategoryModel, type Category } from "../models/category.model.js";
import { ApiError } from "../utils/api-error.js";
import type {
  CreateCategoryInput,
  ListCategoriesQuery,
  UpdateCategoryInput
} from "../validators/category.validation.js";

type MutationContext = {
  userId: string;
};

const buildCategoryFilter = (query: ListCategoriesQuery): FilterQuery<Category> => {
  const filter: FilterQuery<Category> = {};

  if (query.search) {
    const searchPattern = new RegExp(query.search, "i");

    filter.$or = [{ name: searchPattern }, { slug: searchPattern }, { description: searchPattern }];
  }

  if (typeof query.isActive === "boolean") {
    filter.isActive = query.isActive;
  }

  return filter;
};

export const createCategory = async (input: CreateCategoryInput, context: MutationContext) => {
  const existingCategory = await CategoryModel.exists({ slug: input.slug });

  if (existingCategory) {
    throw new ApiError(409, "Category slug already exists");
  }

  return CategoryModel.create({
    ...input,
    createdBy: context.userId,
    updatedBy: context.userId
  });
};

export const listCategories = async (query: ListCategoriesQuery) => {
  const filter = buildCategoryFilter(query);
  const skip = (query.page - 1) * query.limit;

  const [items, total] = await Promise.all([
    CategoryModel.find(filter).sort({ sortOrder: 1, createdAt: -1 }).skip(skip).limit(query.limit),
    CategoryModel.countDocuments(filter)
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

export const getCategoryById = async (id: string) => {
  const category = await CategoryModel.findById(id);

  if (!category) {
    throw new ApiError(404, "Category not found");
  }

  return category;
};

export const updateCategory = async (
  id: string,
  input: UpdateCategoryInput,
  context: MutationContext
) => {
  if (input.slug) {
    const existingCategory = await CategoryModel.exists({
      _id: { $ne: id },
      slug: input.slug
    });

    if (existingCategory) {
      throw new ApiError(409, "Category slug already exists");
    }
  }

  const category = await CategoryModel.findByIdAndUpdate(
    id,
    {
      ...input,
      updatedBy: context.userId
    },
    {
      new: true,
      runValidators: true
    }
  );

  if (!category) {
    throw new ApiError(404, "Category not found");
  }

  return category;
};

export const deleteCategory = async (id: string) => {
  const category = await CategoryModel.findByIdAndDelete(id);

  if (!category) {
    throw new ApiError(404, "Category not found");
  }

  return category;
};
