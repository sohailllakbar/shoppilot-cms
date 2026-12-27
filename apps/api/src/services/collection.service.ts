import type { QueryFilter, SortOrder } from "mongoose";
import { CategoryModel } from "../models/category.model.js";
import { CollectionModel, type Collection } from "../models/collection.model.js";
import { ProductModel, type Product } from "../models/product.model.js";
import { ApiError } from "../utils/api-error.js";
import { choiceFilters, onSaleFilter } from "../utils/catalog-filters.js";
import { escapeRegex } from "../utils/search.js";
import type { CreateCollectionInput, GetCollectionBySlugQuery, ListCollectionsQuery, UpdateCollectionInput } from "../validators/collection.validation.js";

type MutationContext = {
  userId: string;
};

const buildCollectionFilter = (query: ListCollectionsQuery): QueryFilter<Collection> => {
  const filter: QueryFilter<Collection> = {};
  if (typeof query.isActive === "boolean") filter.isActive = query.isActive;
  if (query.sourceType) filter.sourceType = query.sourceType;
  if (query.search) {
    const searchPattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [{ name: searchPattern }, { slug: searchPattern }, { description: searchPattern }, { productTags: searchPattern }];
  }
  return filter;
};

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

const ensureUniqueSlug = async (slug?: string, collectionId?: string) => {
  if (!slug) return;
  const existingCollection = await CollectionModel.exists({
    ...(collectionId ? { _id: { $ne: collectionId } } : {}),
    slug
  });
  if (existingCollection) throw new ApiError(409, "Collection slug already exists");
};

const ensureReferencesExist = async (input: { linkedCategory?: string | null; linkedProducts?: string[] }) => {
  if (input.linkedCategory) {
    const category = await CategoryModel.exists({ _id: input.linkedCategory });
    if (!category) throw new ApiError(400, "Linked category does not exist");
  }

  if (input.linkedProducts?.length) {
    const productCount = await ProductModel.countDocuments({ _id: { $in: input.linkedProducts } });
    if (productCount !== input.linkedProducts.length) throw new ApiError(400, "One or more linked products do not exist");
  }
};

const ensureFilterCategoriesExist = async (categoryIds?: string[]) => {
  if (!categoryIds?.length) return;
  const categoryCount = await CategoryModel.countDocuments({ _id: { $in: categoryIds } });
  if (categoryCount !== categoryIds.length) throw new ApiError(400, "One or more filter categories do not exist");
};

export const buildProductFilterForCollection = (collection: Collection): QueryFilter<Product> => {
  const filter: QueryFilter<Product> = { isActive: true };

  if (collection.sourceType === "category" && collection.linkedCategory) {
    filter.category = collection.linkedCategory;
  }

  if (collection.sourceType === "tag" && collection.productTags.length) {
    filter.tags = { $in: collection.productTags };
  }

  if (collection.sourceType === "sale") {
    filter.discountPrice = { $ne: null };
  }

  if (collection.sourceType === "featured") {
    filter.isFeatured = true;
  }

  if (collection.sourceType === "manual") {
    filter._id = { $in: collection.linkedProducts };
  }

  if (collection.filterCategories.length) {
    filter.category = { $in: collection.filterCategories };
  }

  if (collection.filterSizes.length) {
    filter.sizes = { $in: collection.filterSizes };
  }

  if (collection.filterColors.length) {
    filter.colors = { $in: collection.filterColors };
  }

  if (collection.minPrice !== null || collection.maxPrice !== null) {
    filter.price = {};
    if (collection.minPrice !== null) filter.price.$gte = collection.minPrice;
    if (collection.maxPrice !== null) filter.price.$lte = collection.maxPrice;
  }

  if (collection.inStockOnly) {
    filter.stock = { $gt: 0 };
  }

  return filter;
};

const applyRuntimeProductFilters = (filter: QueryFilter<Product>, query: GetCollectionBySlugQuery) => {
  const andFilters: QueryFilter<Product>[] = [];

  if (query.search) {
    const searchPattern = new RegExp(escapeRegex(query.search), "i");
    andFilters.push({
      $or: [
        { name: searchPattern },
        { slug: searchPattern },
        { description: searchPattern },
        { shortDescription: searchPattern },
        { sku: searchPattern },
        { tags: searchPattern },
        { saleLabel: searchPattern },
        { "attributes.label": searchPattern },
        { "attributes.value": searchPattern },
        { "options.name": searchPattern },
        { "options.choices.label": searchPattern }
      ]
    });
  }

  // Added to the collection's own rules, never in place of them.
  if (query.category) andFilters.push({ category: query.category });
  andFilters.push(...choiceFilters(query));
  if (query.inStockOnly) andFilters.push({ stock: { $gt: 0 } });
  if (query.onSale) andFilters.push(onSaleFilter());
  if (query.tag) andFilters.push({ tags: new RegExp(escapeRegex(query.tag), "i") });

  const attributeFilter = parseAttributeFilter(query.attribute);
  if (attributeFilter) {
    filter.attributes = {
      $elemMatch: {
        key: attributeFilter.key,
        value: new RegExp(escapeRegex(attributeFilter.value), "i")
      }
    };
  }

  if (typeof query.minPrice === "number" || typeof query.maxPrice === "number") {
    andFilters.push({
      $expr: {
        $and: [
          ...(typeof query.minPrice === "number" ? [{ $gte: [effectivePriceExpression, query.minPrice] }] : []),
          ...(typeof query.maxPrice === "number" ? [{ $lte: [effectivePriceExpression, query.maxPrice] }] : [])
        ]
      }
    });
  }

  if (andFilters.length) {
    filter.$and = [...(Array.isArray(filter.$and) ? filter.$and : []), ...andFilters];
  }

  return filter;
};

const buildProductSort = (query: GetCollectionBySlugQuery, collection: Collection): Record<string, SortOrder> => {
  if (query.sort === "newest") return { createdAt: -1 };
  if (query.sort === "price_asc" || query.sort === "price-asc") return { discountPrice: 1, price: 1, createdAt: -1 };
  if (query.sort === "price_desc" || query.sort === "price-desc") return { discountPrice: -1, price: -1, createdAt: -1 };
  if (query.sort === "name_asc" || query.sort === "name-asc") return { name: 1, createdAt: -1 };
  if (collection.sourceType === "latest") return { createdAt: -1 };
  return { isFeatured: -1, createdAt: -1 };
};

export const createCollection = async (input: CreateCollectionInput, context: MutationContext) => {
  await ensureUniqueSlug(input.slug);
  await ensureReferencesExist(input);
  await ensureFilterCategoriesExist(input.filterCategories);
  return CollectionModel.create({ ...input, createdBy: context.userId, updatedBy: context.userId });
};

/** A photo for a collection without its own one: its newest product, the owner's favourites first. */
const productPhotoFor = async (collection: Collection) => {
  const product = await ProductModel.findOne({ $and: [buildProductFilterForCollection(collection), { "images.0": { $exists: true } }] })
    .sort({ isFeatured: -1, createdAt: -1 })
    .select("images")
    .lean();
  return product?.images[0] ?? "";
};

export const listCollections = async (query: ListCollectionsQuery) => {
  const filter = buildCollectionFilter(query);
  const skip = (query.page - 1) * query.limit;
  const [collections, total] = await Promise.all([
    CollectionModel.find(filter).populate("linkedCategory", "name slug").sort({ sortOrder: 1, createdAt: -1 }).skip(skip).limit(query.limit),
    CollectionModel.countDocuments(filter)
  ]);

  const coverImages = await Promise.all(collections.map((collection) => collection.image || productPhotoFor(collection)));

  return {
    collections: collections.map((collection, index) => ({ ...collection.toJSON(), coverImage: coverImages[index] })),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  };
};

export const getCollectionById = async (id: string) => {
  const collection = await CollectionModel.findById(id).populate("linkedCategory", "name slug");
  if (!collection) throw new ApiError(404, "Collection not found");
  return collection;
};

/** The products a live collection holds, before a shopper narrows them down. */
export const getLiveCollectionFilter = async (slug: string): Promise<QueryFilter<Product>> => {
  const collection = await CollectionModel.findOne({ slug, isActive: true });
  if (!collection) throw new ApiError(404, "Collection not found");
  return buildProductFilterForCollection(collection);
};

export const getCollectionBySlugWithProducts = async (slug: string, query: GetCollectionBySlugQuery) => {
  const collection = await CollectionModel.findOne({ slug, isActive: true }).populate("linkedCategory", "name slug");
  if (!collection) throw new ApiError(404, "Collection not found");

  const skip = (query.page - 1) * query.limit;
  const productFilter = applyRuntimeProductFilters(buildProductFilterForCollection(collection), query);
  const sort = buildProductSort(query, collection);
  const [products, total] = await Promise.all([
    ProductModel.find(productFilter).populate("category", "name slug").sort(sort).skip(skip).limit(query.limit),
    ProductModel.countDocuments(productFilter)
  ]);

  return {
    collection,
    products,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  };
};

export const updateCollection = async (id: string, input: UpdateCollectionInput, context: MutationContext) => {
  await ensureUniqueSlug(input.slug, id);
  await ensureReferencesExist({
    linkedCategory: input.linkedCategory,
    linkedProducts: input.linkedProducts ?? []
  });
  await ensureFilterCategoriesExist(input.filterCategories);

  const collection = await CollectionModel.findByIdAndUpdate(id, { ...input, updatedBy: context.userId }, { new: true, runValidators: true }).populate("linkedCategory", "name slug");
  if (!collection) throw new ApiError(404, "Collection not found");
  return collection;
};

export const deleteCollection = async (id: string) => {
  const collection = await CollectionModel.findByIdAndDelete(id);
  if (!collection) throw new ApiError(404, "Collection not found");
  return collection;
};
