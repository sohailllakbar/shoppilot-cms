import type { QueryFilter } from "mongoose";
import { CategoryModel, type Category } from "../models/category.model.js";
import { ProductModel } from "../models/product.model.js";
import { ApiError } from "../utils/api-error.js";
import { escapeRegex } from "../utils/search.js";
import type {
  CreateCategoryInput,
  ListCategoriesQuery,
  UpdateCategoryInput
} from "../validators/category.validation.js";

type MutationContext = {
  userId: string;
};

const buildCategoryFilter = (query: ListCategoriesQuery): QueryFilter<Category> => {
  const filter: QueryFilter<Category> = {};

  if (query.search) {
    const searchPattern = new RegExp(escapeRegex(query.search), "i");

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
    CategoryModel.find(filter).sort({ sortOrder: 1, createdAt: -1 }).skip(skip).limit(query.limit).lean(),
    CategoryModel.countDocuments(filter)
  ]);
  const categoryIds = items.map((item) => item._id);
  const productCounts = categoryIds.length
    ? await ProductModel.aggregate<{ _id: typeof categoryIds[number]; count: number; liveCount: number; coverImage: string | null }>([
        { $match: { category: { $in: categoryIds } } },
        { $sort: { isActive: -1, isFeatured: -1, createdAt: -1 } },
        {
          $group: {
            _id: "$category",
            count: { $sum: 1 },
            liveCount: { $sum: { $cond: ["$isActive", 1, 0] } },
            coverImage: { $first: { $cond: ["$isActive", { $arrayElemAt: ["$images", 0] }, null] } }
          }
        }
      ])
    : [];
  const countsByCategory = new Map(productCounts.map((item) => [String(item._id), item]));

  return {
    items: items.map(({ sizeChart, ...item }) => {
      const counts = countsByCategory.get(String(item._id));
      return {
        ...item,
        // The chart itself comes with a single category or product: lists stay small.
        hasSizeChart: Boolean(sizeChart),
        // Every product, for the admin. Shoppers see how many are on sale, and a photo of one of them.
        productCount: counts?.count ?? 0,
        liveProductCount: counts?.liveCount ?? 0,
        coverImage: item.image || counts?.coverImage || ""
      };
    }),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  };
};

export const getCategorySummary = async () => {
  const [totalCategories, activeCategories, inactiveCategories] = await Promise.all([
    CategoryModel.countDocuments(),
    CategoryModel.countDocuments({ isActive: true }),
    CategoryModel.countDocuments({ isActive: false })
  ]);

  return {
    totalCategories,
    activeCategories,
    inactiveCategories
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
      returnDocument: "after",
      runValidators: true
    }
  );

  if (!category) {
    throw new ApiError(404, "Category not found");
  }

  return category;
};

export const deleteCategory = async (id: string) => {
  const productCount = await ProductModel.countDocuments({ category: id });

  if (productCount > 0) {
    throw new ApiError(409, "Move or reassign products before deleting this category");
  }

  const category = await CategoryModel.findByIdAndDelete(id);

  if (!category) {
    throw new ApiError(404, "Category not found");
  }

  return category;
};
