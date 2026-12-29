import type { QueryFilter, SortOrder } from "mongoose";
import { CategoryModel } from "../models/category.model.js";
import { CollectionModel, type Collection } from "../models/collection.model.js";
import { ProductModel, type Product } from "../models/product.model.js";
import { ApiError } from "../utils/api-error.js";
import { choiceFilters, factFilters, onSaleFilter } from "../utils/catalog-filters.js";
import { escapeRegex } from "../utils/search.js";
import { findProductsInOrder } from "./productOrder.service.js";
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

/** What shoppers pay now. */
const effectivePriceExpression = { $ifNull: ["$discountPrice", "$price"] };
/** The same without a running sale. A sale must not choose its products by the prices it made itself. */
export const ownPriceExpression = { $ifNull: [{ $cond: [{ $ifNull: ["$sale.id", false] }, "$sale.discountPrice", "$discountPrice"] }, "$price"] };

/** One of these words, however it was written: "eid" also finds "Eid". */
const anyOf = (words: string[]) => ({ $in: words.map((word) => new RegExp(`^${escapeRegex(word)}$`, "i")) });

type PriceExpression = typeof effectivePriceExpression | typeof ownPriceExpression;
const priceBetween = (paid: PriceExpression, min?: number | null, max?: number | null): QueryFilter<Product>[] => {
  const limits = [...(typeof min === "number" ? [{ $gte: [paid, min] }] : []), ...(typeof max === "number" ? [{ $lte: [paid, max] }] : [])];
  return limits.length ? [{ $expr: { $and: limits } }] : [];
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

export const buildProductFilterForCollection = (collection: Collection, paid: PriceExpression = effectivePriceExpression): QueryFilter<Product> => {
  const filter: QueryFilter<Product> = { isActive: true };

  if (collection.sourceType === "category" && collection.linkedCategory) {
    filter.category = collection.linkedCategory;
  }

  if (collection.sourceType === "tag" && collection.productTags.length) {
    filter.tags = anyOf(collection.productTags);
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
    filter.sizes = anyOf(collection.filterSizes);
  }

  if (collection.filterColors.length) {
    filter.colors = anyOf(collection.filterColors);
  }

  const [price] = priceBetween(paid, collection.minPrice, collection.maxPrice);
  if (price) Object.assign(filter, price);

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

  andFilters.push(...factFilters(query.attribute));

  andFilters.push(...priceBetween(effectivePriceExpression, query.minPrice, query.maxPrice));

  if (andFilters.length) {
    filter.$and = [...(Array.isArray(filter.$and) ? filter.$and : []), ...andFilters];
  }

  return filter;
};

const buildProductSort = (query: GetCollectionBySlugQuery, collection: Collection): Record<string, SortOrder> => {
  if (query.sort === "newest") return { createdAt: -1 };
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

/** `isForStaff` adds how many products each one holds. Shoppers do not need it, so they do not wait for it. */
export const listCollections = async (query: ListCollectionsQuery, isForStaff = false) => {
  const filter = buildCollectionFilter(query);
  const skip = (query.page - 1) * query.limit;
  const [collections, total] = await Promise.all([
    CollectionModel.find(filter).populate("linkedCategory", "name slug").sort({ sortOrder: 1, createdAt: -1 }).skip(skip).limit(query.limit),
    CollectionModel.countDocuments(filter)
  ]);

  const [coverImages, counts] = await Promise.all([
    Promise.all(collections.map((collection) => collection.image || productPhotoFor(collection))),
    Promise.all(isForStaff ? collections.map((collection) => ProductModel.countDocuments(buildProductFilterForCollection(collection))) : [])
  ]);

  return {
    collections: collections.map((collection, index) => ({ ...collection.toJSON(), coverImage: coverImages[index], ...(isForStaff ? { productCount: counts[index] } : {}) })),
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
  const [products, total] = await Promise.all([
    findProductsInOrder({
      filter: productFilter,
      sort: query.sort,
      otherwise: buildProductSort(query, collection),
      // Chosen by hand: in the order the owner put them, until a shopper asks for another one.
      picked: collection.sourceType === "manual" && !/^(newest|name[-_]asc)$/.test(query.sort) ? collection.linkedProducts : undefined,
      skip,
      limit: query.limit
    }),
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

  const collection = await CollectionModel.findByIdAndUpdate(id, { ...input, updatedBy: context.userId }, { returnDocument: "after", runValidators: true }).populate("linkedCategory", "name slug");
  if (!collection) throw new ApiError(404, "Collection not found");
  return collection;
};

export const deleteCollection = async (id: string) => {
  const collection = await CollectionModel.findByIdAndDelete(id);
  if (!collection) throw new ApiError(404, "Collection not found");
  return collection;
};
