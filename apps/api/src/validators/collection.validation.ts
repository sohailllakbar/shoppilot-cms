import { z } from "zod";
import { collectionBannerPositions, collectionLayouts, collectionSourceTypes } from "../models/collection.model.js";
import { booleanQuerySchema, objectIdSchema, paginationQuerySchema } from "./common.validation.js";

const slugSchema = z
  .string({
    required_error: "Collection slug is required",
    invalid_type_error: "Collection slug must be a string"
  })
  .trim()
  .min(2, "Collection slug must be at least 2 characters")
  .max(140, "Collection slug must be at most 140 characters")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase words separated by hyphens");

const optionalObjectId = objectIdSchema.nullable().optional().default(null);
const optionalStringArray = z.array(z.string().trim().min(1).max(80)).optional().default([]);
const optionalObjectIdArray = z.array(objectIdSchema).optional().default([]);
const optionalPrice = z.number().min(0).nullable().optional().default(null);

const validatePriceRange = (body: { minPrice?: number | null; maxPrice?: number | null }) => body.minPrice === null || body.minPrice === undefined || body.maxPrice === null || body.maxPrice === undefined || body.minPrice <= body.maxPrice;

const collectionBodyBaseSchema = z.object({
  name: z
    .string({
      required_error: "Collection name is required",
      invalid_type_error: "Collection name must be a string"
    })
    .trim()
    .min(2, "Collection name must be at least 2 characters")
    .max(120, "Collection name must be at most 120 characters"),
  slug: slugSchema,
  description: z.string().trim().max(1200).optional().default(""),
  image: z.string().trim().url().or(z.literal("")).optional().default(""),
  mobileImage: z.string().trim().url().or(z.literal("")).optional().default(""),
  sourceType: z.enum(collectionSourceTypes).optional().default("manual"),
  linkedCategory: optionalObjectId,
  linkedProducts: optionalObjectIdArray,
  productTags: optionalStringArray,
  filterCategories: optionalObjectIdArray,
  filterSizes: optionalStringArray,
  filterColors: optionalStringArray,
  minPrice: optionalPrice,
  maxPrice: optionalPrice,
  inStockOnly: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.number().int().min(0).optional().default(0),
  metaTitle: z.string().trim().max(160).optional().default(""),
  metaDescription: z.string().trim().max(300).optional().default(""),
  metaKeywords: optionalStringArray,
  ogImage: z.string().trim().url().or(z.literal("")).optional().default(""),
  layout: z.enum(collectionLayouts).optional().default("grid"),
  productsPerRow: z.number().int().min(2).max(5).optional().default(4),
  showFilters: z.boolean().optional().default(true),
  showSorting: z.boolean().optional().default(true),
  bannerPosition: z.enum(collectionBannerPositions).optional().default("top")
});

const collectionBodySchema = collectionBodyBaseSchema.refine(validatePriceRange, {
  message: "Minimum price cannot be greater than maximum price",
  path: ["minPrice"]
});

export const createCollectionSchema = z.object({
  body: collectionBodySchema
});

export const updateCollectionSchema = z.object({
  params: z.object({
    id: objectIdSchema
  }),
  body: collectionBodyBaseSchema
    .partial()
    .refine((body) => Object.keys(body).length > 0, {
      message: "At least one collection field is required"
    })
    .refine(validatePriceRange, {
      message: "Minimum price cannot be greater than maximum price",
      path: ["minPrice"]
    })
});

export const getCollectionByIdSchema = z.object({
  params: z.object({
    id: objectIdSchema
  })
});

export const getCollectionBySlugSchema = z.object({
  params: z.object({
    slug: slugSchema
  }),
  query: z.object({
    ...paginationQuerySchema,
    search: z.string().trim().min(1).max(120).optional(),
    sort: z.enum(["featured", "relevance", "newest", "price_asc", "price_desc", "name_asc", "price-asc", "price-desc", "name-asc"]).optional().default("featured"),
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
    size: z.string().trim().min(1).max(300).optional(),
    color: z.string().trim().min(1).max(300).optional(),
    category: objectIdSchema.optional(),
    inStockOnly: booleanQuerySchema,
    onSale: booleanQuerySchema,
    tag: z.string().trim().min(1).max(80).optional(),
    attribute: z.string().trim().min(1).max(200).optional()
  })
});

export const listCollectionsSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    search: z.string().trim().min(1).max(120).optional(),
    isActive: booleanQuerySchema,
    sourceType: z.enum(collectionSourceTypes).optional()
  })
});

export type CreateCollectionInput = z.infer<typeof createCollectionSchema>["body"];
export type GetCollectionBySlugQuery = z.infer<typeof getCollectionBySlugSchema>["query"];
export type ListCollectionsQuery = z.infer<typeof listCollectionsSchema>["query"];
export type UpdateCollectionInput = z.infer<typeof updateCollectionSchema>["body"];
