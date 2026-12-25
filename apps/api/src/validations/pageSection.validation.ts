import { z } from "zod";
import { pageSectionDataSources, pageSectionLayouts, pageSectionTypes } from "../models/pageSection.model.js";
import { booleanQuerySchema, paginationQuerySchema } from "../validators/common.validation.js";

const objectIdRegex = /^[a-f\d]{24}$/i;
const optionalString = z.string().trim().optional();
const optionalUrlOrEmpty = (message: string) => z.string().trim().url(message).or(z.literal("")).optional();
const optionalObjectId = (message: string) => z.string().trim().regex(objectIdRegex, message).nullable().optional();
const objectIdArray = z.array(z.string().trim().regex(objectIdRegex, "Invalid product ID")).optional().default([]);

const pageKeySchema = z
  .string({ required_error: "Page key is required" })
  .trim()
  .min(1, "Page key is required")
  .transform((value) => value.toLowerCase());

const pageSectionBodySchema = z.object({
  pageKey: pageKeySchema,
  type: z.enum(pageSectionTypes, { required_error: "Section type is required" }),
  title: optionalString.default(""),
  subtitle: optionalString.default(""),
  description: optionalString.default(""),
  image: optionalUrlOrEmpty("Section image URL must be valid").default(""),
  buttonText: optionalString.default(""),
  buttonLink: optionalString.default(""),
  dataSource: z.enum(pageSectionDataSources).optional().default("manual"),
  linkedCategory: optionalObjectId("Invalid category ID").default(null),
  linkedProducts: objectIdArray,
  linkedBanner: optionalObjectId("Invalid banner ID").default(null),
  layout: z.enum(pageSectionLayouts).optional().default("grid"),
  sortOrder: z.number().min(0, "Sort order cannot be negative").optional().default(0),
  isActive: z.boolean().optional().default(true),
  settings: z.record(z.unknown()).optional().default({})
});

export const createPageSectionSchema = z.object({
  body: pageSectionBodySchema
});

export const listPageSectionsSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    pageKey: z.string().trim().optional(),
    search: z.string().trim().max(120).optional(),
    type: z.enum(pageSectionTypes).optional(),
    isActive: booleanQuerySchema,
    sortBy: z.enum(["createdAt", "updatedAt", "title", "sortOrder"]).optional().default("sortOrder"),
    sortOrder: z.enum(["asc", "desc"]).optional().default("asc")
  })
});

export const listActivePageSectionsSchema = z.object({
  query: z.object({
    pageKey: z.string().trim().default("home")
  })
});

export const pageSectionIdSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid page section ID")
  })
});

export const updatePageSectionSchema = z.object({
  params: pageSectionIdSchema.shape.params,
  body: pageSectionBodySchema.partial().refine((body) => Object.keys(body).length > 0, {
    message: "At least one section field is required"
  })
});

export const reorderPageSectionsSchema = z.object({
  body: z.object({
    pageKey: pageKeySchema,
    ids: z
      .array(z.string().regex(objectIdRegex, "Invalid page section ID"))
      .min(1, "At least one section is required")
      .max(100, "Too many sections")
      .refine((ids) => new Set(ids).size === ids.length, { message: "Each section can be in the list only once" })
  })
});

export const updatePageSectionStatusSchema = z.object({
  params: pageSectionIdSchema.shape.params,
  body: z.object({
    isActive: z.boolean({ required_error: "Section status is required" })
  })
});

export type CreatePageSectionInput = z.infer<typeof createPageSectionSchema>["body"];
export type ListPageSectionsQuery = z.infer<typeof listPageSectionsSchema>["query"];
export type ListActivePageSectionsQuery = z.infer<typeof listActivePageSectionsSchema>["query"];
export type UpdatePageSectionInput = z.infer<typeof updatePageSectionSchema>["body"];
export type ReorderPageSectionsInput = z.infer<typeof reorderPageSectionsSchema>["body"];
export type UpdatePageSectionStatusInput = z.infer<typeof updatePageSectionStatusSchema>["body"];
