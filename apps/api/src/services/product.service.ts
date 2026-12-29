import type { QueryFilter, SortOrder, Types } from "mongoose";
import { requireStoreId } from "../context/tenant-context.js";
import { CategoryModel } from "../models/category.model.js";
import { ProductModel, type Product } from "../models/product.model.js";
import { ApiError } from "../utils/api-error.js";
import { buildCatalogFilters, choiceFilters, factFilters, onSaleFilter } from "../utils/catalog-filters.js";
import { escapeRegex, rankProducts, searchPatterns } from "../utils/search.js";
import { getLiveCollectionFilter } from "./collection.service.js";
import { assertProductLimitNotReached } from "./plan-limit.service.js";
import { findProductsInOrder } from "./productOrder.service.js";
import { applySales, takeOffSale } from "./sale.service.js";
import { findSourcesOfWords } from "./ownWords.service.js";
import type {
  CreateProductInput,
  ListProductsQuery,
  ProductFiltersQuery,
  UpdateProductInput
} from "../validators/product.validation.js";

type MutationContext = {
  userId: string;
};

const effectivePriceExpression = {
  $ifNull: ["$discountPrice", "$price"]
};

type ProductSearch = {
  text: string;
  patterns: string[];
  categories: Map<string, { _id: Types.ObjectId; name: string; slug: string }>;
  /** One filter for each word, so a product must answer every word. */
  filters: QueryFilter<Product>[];
};

const searchedFields = [
  "name",
  "slug",
  "description",
  "shortDescription",
  "tags",
  "saleLabel",
  "metaTitle",
  "metaDescription",
  "attributes.label",
  "attributes.value",
  "attributes.groupLabel",
  "options.name",
  "options.choices.label"
];

const readProductSearch = async (text: string): Promise<ProductSearch> => {
  const patterns = searchPatterns(text);
  const [categories, sources] = await Promise.all([CategoryModel.find().select("name slug").lean(), findSourcesOfWords(text)]);
  // The office searches for a part of a product code, which is not always the start of a word.
  const bySku: QueryFilter<Product> = { sku: new RegExp(escapeRegex(text), "i") };

  return {
    text,
    patterns,
    categories: new Map(categories.map(({ _id, name, slug }) => [String(_id), { _id, name, slug }])),
    filters: patterns.length
      ? patterns.map((pattern, index) => {
          const word = new RegExp(pattern, "iu");
          // What a shopper typed in the second language stands in the translations, and those lead to the owner's own words.
          const known = sources[index] ?? [];
          const inCategories = categories.filter((category) => word.test(`${category.name} ${category.slug}`) || known.includes(category.name)).map((category) => category._id);
          return {
            $or: [
              ...searchedFields.map((field) => ({ [field]: { $regex: pattern, $options: "i" } })),
              ...(known.length ? searchedFields.map((field) => ({ [field]: { $in: known } })) : []),
              bySku,
              ...(inCategories.length ? [{ category: { $in: inCategories } }] : [])
            ]
          };
        })
      : [bySku]
  };
};

const buildProductFilter = (query: ListProductsQuery, search: ProductSearch | null): QueryFilter<Product> => {
  const filter: QueryFilter<Product> = {};
  const andFilters: QueryFilter<Product>[] = [];

  if (search) {
    andFilters.push(...search.filters);
  }

  andFilters.push(...choiceFilters(query));

  if (query.ids) {
    filter._id = { $in: query.ids.split(",") };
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

  if (query.soldOutOnly) {
    andFilters.push({ stock: { $lte: 0 } });
  }

  if (query.onSale) {
    andFilters.push(onSaleFilter());
  }

  if (query.tag) {
    filter.tags = new RegExp(escapeRegex(query.tag), "i");
  }

  andFilters.push(...factFilters(query.attribute));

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
  if (query.sort === "name-asc") return { name: 1 };
  return { isFeatured: -1, createdAt: -1 };
};

const ensureCategoryExists = async (categoryId: string) => {
  const category = await CategoryModel.exists({ _id: categoryId });

  if (!category) {
    throw new ApiError(400, "Category does not exist");
  }
};

const ensureUniqueProductFields = async (input: { slug?: string; sku?: string; variantSkus?: string[] }, productId?: string) => {
  const duplicateConditions: QueryFilter<Product>[] = [];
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

/** Only products of this shop, each once, and never the product itself. */
const readGoesWith = async (ids: string[], productId?: string) => {
  const wanted = [...new Set(ids.map((id) => id.toLowerCase()))].filter((id) => id !== productId);
  if (!wanted.length) return [];
  const known = new Set((await ProductModel.find({ _id: { $in: wanted } }).select("_id").lean()).map(({ _id }) => String(_id)));
  return wanted.filter((id) => known.has(id));
};

export const createProduct = async (input: CreateProductInput, context: MutationContext) => {
  await assertProductLimitNotReached(requireStoreId());
  await ensureCategoryExists(input.category);
  await ensureUniqueProductFields({
    sku: input.sku,
    slug: input.slug,
    variantSkus: input.variants.map((variant) => variant.sku).filter(Boolean)
  });

  const product = await ProductModel.create({
    ...input,
    goesWith: await readGoesWith(input.goesWith),
    createdBy: context.userId,
    updatedBy: context.userId
  });
  await applySales(product.id);
  return getProductById(product.id);
};

/** The store team also gets the prices that come back after a sale. */
type ReadOptions = { forTeam?: boolean };
const teamFields = ({ forTeam }: ReadOptions) => (forTeam ? "+sale +isSample" : "");

const listBestMatches = async (query: ListProductsQuery, search: ProductSearch, options: ReadOptions) => {
  const readMatches = (wanted: ProductSearch) =>
    ProductModel.find(buildProductFilter(query, wanted)).select("name category tags sku isFeatured createdAt").lean();

  let matches = await readMatches(search);
  // Nothing answers every word: show what answers some of them, and say so.
  const closestMatches = !matches.length && search.filters.length > 1;
  if (closestMatches) matches = await readMatches({ ...search, filters: [{ $or: search.filters }] });

  const ranked = rankProducts(
    matches.map((product) => {
      const category = search.categories.get(String(product.category));
      return { ...product, categoryText: category && `${category.name} ${category.slug}` };
    }),
    search.patterns,
    search.text
  );
  const pageIds = ranked.slice((query.page - 1) * query.limit, query.page * query.limit).map((product) => String(product._id));
  const products = pageIds.length ? await ProductModel.find({ _id: { $in: pageIds } }).select(teamFields(options)) : [];

  return {
    // The categories are already here, so they are added instead of read again.
    items: pageIds.flatMap((id) => {
      const product = products.find((item) => item.id === id);
      return product ? [{ ...product.toObject(), category: search.categories.get(String(product.category)) ?? null }] : [];
    }),
    pagination: {
      page: query.page,
      limit: query.limit,
      total: ranked.length,
      totalPages: Math.ceil(ranked.length / query.limit)
    },
    ...(closestMatches && ranked.length ? { closestMatches: true } : {})
  };
};

export const listProducts = async (query: ListProductsQuery, options: ReadOptions = {}) => {
  const search = query.search ? await readProductSearch(query.search) : null;
  if (search && query.sort === "relevance") return listBestMatches(query, search, options);

  const filter = buildProductFilter(query, search);
  const skip = (query.page - 1) * query.limit;

  const [items, total] = await Promise.all([
    findProductsInOrder({ filter, sort: query.sort, otherwise: buildProductSort(query), skip, limit: query.limit, fields: teamFields(options) }),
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

/** The sizes, colours and other choices in the live products of the shop, a category or a collection. */
export const getProductFilters = async (query: ProductFiltersQuery) => {
  const products = await ProductModel.find({
    ...(query.collection ? await getLiveCollectionFilter(query.collection) : {}),
    ...(query.category ? { category: query.category } : {}),
    isActive: true
  })
    .select("price discountPrice sizes colors tags attributes.key attributes.label attributes.type attributes.value attributes.showOnStorefront options.name options.showOnStorefront options.choices.label options.choices.colorHex options.choices.enabled variants.enabled variants.stock variants.optionValues")
    .lean();
  return buildCatalogFilters(products);
};

export const getProductById = async (id: string) => {
  const product = await ProductModel.findById(id)
    .select("+sale +isSample")
    .populate("category", "name slug")
    .populate({ path: "goesWith", select: "name images isActive" });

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
  })
    .populate("category", "name slug sizeChart")
    // What a card needs, and what the sheet with sizes and colours needs.
    .populate({ path: "goesWith", match: { isActive: true }, select: "name slug price discountPrice saleEndsAt images sizes colors options variants stock personalText saleLabel" });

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

  const goesWith = input.goesWith && (await readGoesWith(input.goesWith, id));

  // What is saved here are the product's own prices, so a running sale steps aside for a moment.
  await takeOffSale(id);
  try {
    const product = await ProductModel.findByIdAndUpdate(
      id,
      {
        ...input,
        ...(goesWith ? { goesWith } : {}),
        // A sample that the owner has worked on is their own product from now on.
        ...(input.name ? { isSample: false } : {}),
        updatedBy: context.userId
      },
      {
        returnDocument: "after",
        runValidators: true
      }
    );

    if (!product) {
      throw new ApiError(404, "Product not found");
    }
  } finally {
    await applySales(id);
  }

  return getProductById(id);
};

export const deleteProduct = async (id: string) => {
  const product = await ProductModel.findByIdAndDelete(id);

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  return product;
};
