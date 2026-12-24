import type { FilterQuery, SortOrder } from "mongoose";
import { requireStoreId } from "../context/tenant-context.js";
import { CategoryModel } from "../models/category.model.js";
import { ProductModel, type Product } from "../models/product.model.js";
import { ApiError } from "../utils/api-error.js";
import { assertProductLimitNotReached } from "./plan-limit.service.js";
import type {
  CreateProductInput,
  ListProductsQuery,
  UpdateProductInput
} from "../validators/product.validation.js";

type MutationContext = {
  userId: string;
};

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const effectivePriceExpression = {
  $ifNull: ["$discountPrice", "$price"]
};

const parseAttributeFilter = (value?: string) => {
  if (!value) return null;
  const [key, ...rest] = value.split(":");
  const attributeValue = rest.join(":").trim();
  if (!key?.trim() || !attributeValue) return null;
  return {
    key: key.trim(),
    value: attributeValue
  };
};

const buildProductFilter = async (query: ListProductsQuery): Promise<FilterQuery<Product>> => {
  const filter: FilterQuery<Product> = {};
  const andFilters: FilterQuery<Product>[] = [];

  if (query.search) {
    const searchPattern = new RegExp(escapeRegex(query.search), "i");
    const matchedCategories = await CategoryModel.find({
      $or: [{ name: searchPattern }, { slug: searchPattern }, { description: searchPattern }]
    }).select("_id");

    andFilters.push({
      $or: [
      { name: searchPattern },
      { slug: searchPattern },
      { description: searchPattern },
      { shortDescription: searchPattern },
      { sku: searchPattern },
      { tags: searchPattern },
      { saleLabel: searchPattern },
      { metaTitle: searchPattern },
      { metaDescription: searchPattern },
      { "attributes.label": searchPattern },
      { "attributes.value": searchPattern },
      { "attributes.groupLabel": searchPattern },
      { "options.name": searchPattern },
      { "options.choices.label": searchPattern },
      ...(matchedCategories.length ? [{ category: { $in: matchedCategories.map((category) => category._id) } }] : [])
      ]
    });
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

  if (typeof query.inStockOnly === "boolean" && query.inStockOnly) {
    andFilters.push({ $or: [{ stock: { $gt: 0 } }, { "variants.stock": { $gt: 0, $exists: true } }] });
  }

  if (query.tag) {
    filter.tags = new RegExp(escapeRegex(query.tag), "i");
  }

  const attributeFilter = parseAttributeFilter(query.attribute);
  if (attributeFilter) {
    filter.attributes = {
      $elemMatch: {
        key: attributeFilter.key,
        value: new RegExp(escapeRegex(attributeFilter.value), "i")
      }
    };
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    andFilters.push({
      $expr: {
      $and: [
        ...(query.minPrice !== undefined ? [{ $gte: [effectivePriceExpression, query.minPrice] }] : []),
        ...(query.maxPrice !== undefined ? [{ $lte: [effectivePriceExpression, query.maxPrice] }] : [])
      ]
      }
    });
  }

  if (andFilters.length) {
    filter.$and = andFilters;
  }

  return filter;
};

const buildProductSort = (query: ListProductsQuery): Record<string, SortOrder> => {
  if (query.sort === "newest") return { createdAt: -1 };
  if (query.sort === "price-asc") return { discountPrice: 1, price: 1, createdAt: -1 };
  if (query.sort === "price-desc") return { discountPrice: -1, price: -1, createdAt: -1 };
  if (query.sort === "name-asc") return { name: 1 };
  if (query.sort === "featured") return { isFeatured: -1, createdAt: -1 };
  return { isFeatured: -1, createdAt: -1 };
};

const ensureCategoryExists = async (categoryId: string) => {
  const category = await CategoryModel.exists({ _id: categoryId });

  if (!category) {
    throw new ApiError(400, "Category does not exist");
  }
};

const ensureUniqueProductFields = async (input: { slug?: string; sku?: string; variantSkus?: string[] }, productId?: string) => {
  const duplicateConditions: FilterQuery<Product>[] = [];
  const skuValues = [input.sku, ...(input.variantSkus ?? [])].filter((value): value is string => Boolean(value));

  if (input.slug) {
    duplicateConditions.push({ slug: input.slug });
  }

  if (skuValues.length) {
    duplicateConditions.push({ sku: { $in: skuValues } });
    duplicateConditions.push({ "variants.sku": { $in: skuValues } });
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
    throw new ApiError(409, "Product slug already exists");
  }

  throw new ApiError(409, "Product SKU already exists");
};

export const createProduct = async (input: CreateProductInput, context: MutationContext) => {
  await assertProductLimitNotReached(requireStoreId());
  await ensureCategoryExists(input.category);
  await ensureUniqueProductFields({
    sku: input.sku,
    slug: input.slug,
    variantSkus: input.variants.map((variant) => variant.sku).filter(Boolean)
  });

  return ProductModel.create({
    ...input,
    createdBy: context.userId,
    updatedBy: context.userId
  });
};

export const listProducts = async (query: ListProductsQuery) => {
  const filter = await buildProductFilter(query);
  const skip = (query.page - 1) * query.limit;
  const sort = buildProductSort(query);

  const [items, total] = await Promise.all([
    ProductModel.find(filter)
      .populate("category", "name slug")
      .sort(sort)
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

/** For the storefront's product page, whose address holds the slug (or the id, on some older links). */
export const getLiveProductBySlug = async (slug: string) => {
  const product = await ProductModel.findOne({
    ...(/^[a-f\d]{24}$/i.test(slug) ? { $or: [{ slug }, { _id: slug }] } : { slug }),
    isActive: true
  }).populate("category", "name slug");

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
      slug: input.slug,
      variantSkus: input.variants?.map((variant) => variant.sku).filter(Boolean)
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
