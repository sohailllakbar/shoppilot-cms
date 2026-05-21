import type { FilterQuery } from "mongoose";
import { CategoryModel } from "../models/category.model.js";
import { ProductModel, type Product } from "../models/product.model.js";
import { ApiError } from "../utils/api-error.js";
import type {
  CreateProductInput,
  ListProductsQuery,
  UpdateProductInput
} from "../validators/product.validation.js";

type MutationContext = {
  userId: string;
};

const buildProductFilter = (query: ListProductsQuery): FilterQuery<Product> => {
  const filter: FilterQuery<Product> = {};

  if (query.search) {
    const searchPattern = new RegExp(query.search, "i");

    filter.$or = [
      { name: searchPattern },
      { slug: searchPattern },
      { description: searchPattern },
      { shortDescription: searchPattern },
      { sku: searchPattern },
      { tags: searchPattern }
    ];
  }

  if (query.category) {
    filter.category = query.category;
  }

  if (typeof query.isActive === "boolean") {
    filter.isActive = query.isActive;
  }

  if (typeof query.isFeatured === "boolean") {
    filter.isFeatured = query.isFeatured;
  }

  return filter;
};

const ensureCategoryExists = async (categoryId: string) => {
  const category = await CategoryModel.exists({ _id: categoryId });

  if (!category) {
    throw new ApiError(400, "Category does not exist");
  }
};

const ensureUniqueProductFields = async (input: { slug?: string; sku?: string }, productId?: string) => {
  const duplicateConditions: FilterQuery<Product>[] = [];

  if (input.slug) {
    duplicateConditions.push({ slug: input.slug });
  }

  if (input.sku) {
    duplicateConditions.push({ sku: input.sku });
  }

  if (duplicateConditions.length === 0) {
    return;
  }

  const duplicateProduct = await ProductModel.findOne({
    ...(productId ? { _id: { $ne: productId } } : {}),
    $or: duplicateConditions
  });

  if (!duplicateProduct) {
    return;
  }

  if (input.slug && duplicateProduct.slug === input.slug) {
    throw new ApiError(409, "Product slug is already in use");
  }

  throw new ApiError(409, "Product SKU is already in use");
};

export const createProduct = async (input: CreateProductInput, context: MutationContext) => {
  await ensureCategoryExists(input.category);
  await ensureUniqueProductFields({
    sku: input.sku,
    slug: input.slug
  });

  return ProductModel.create({
    ...input,
    createdBy: context.userId,
    updatedBy: context.userId
  });
};

export const listProducts = async (query: ListProductsQuery) => {
  const filter = buildProductFilter(query);
  const skip = (query.page - 1) * query.limit;

  const [items, total] = await Promise.all([
    ProductModel.find(filter)
      .populate("category", "name slug")
      .sort({ isFeatured: -1, createdAt: -1 })
      .skip(skip)
      .limit(query.limit),
    ProductModel.countDocuments(filter)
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

export const getProductById = async (id: string) => {
  const product = await ProductModel.findById(id).populate("category", "name slug");

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  return product;
};

export const updateProduct = async (id: string, input: UpdateProductInput, context: MutationContext) => {
  if (input.category) {
    await ensureCategoryExists(input.category);
  }

  await ensureUniqueProductFields(
    {
      sku: input.sku,
      slug: input.slug
    },
    id
  );

  const product = await ProductModel.findByIdAndUpdate(
    id,
    {
      ...input,
      updatedBy: context.userId
    },
    {
      new: true,
      runValidators: true
    }
  ).populate("category", "name slug");

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  return product;
};

export const deleteProduct = async (id: string) => {
  const product = await ProductModel.findByIdAndDelete(id);

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  return product;
};
