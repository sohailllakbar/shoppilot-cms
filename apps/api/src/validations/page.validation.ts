import { z } from "zod";
import { booleanQuerySchema, paginationQuerySchema } from "../validators/common.validation.js";
import { pageStatuses } from "../models/page.model.js";

const slugSchema = z
  .string({
    required_error: "Page slug is required",
    invalid_type_error: "Page slug must be a string"
  })
  .trim()
  .min(1, "Page slug is required")
  .transform((slug) => slug.toLowerCase())
  .refine((slug) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug), {
    message: "Page slug must be URL friendly"
  });

const optionalUrlOrEmpty = (message: string) =>
  z.string().trim().url(message).or(z.literal("")).optional();

const optionalString = z.string().trim().optional();

const pageBodySchema = z.object({
  title: z
    .string({
      required_error: "Page title is required",
      invalid_type_error: "Page title must be a string"
    })
    .trim()
    .min(1, "Page title is required"),
  slug: slugSchema,
  excerpt: optionalString.default(""),
  content: z
    .string({
      required_error: "Page content is required",
      invalid_type_error: "Page content must be a string"
    })
    .trim()
    .min(1, "Page content is required"),
  featuredImage: optionalUrlOrEmpty("Featured image URL must be valid").default(""),
  featuredImagePublicId: optionalString.default(""),
  metaTitle: optionalString.default(""),
  metaDescription: optionalString.default(""),
  metaKeywords: z.array(z.string().trim().min(1, "Meta keyword cannot be empty")).optional().default([]),
  ogImage: optionalUrlOrEmpty("Open Graph image URL must be valid").default(""),
  ogImagePublicId: optionalString.default(""),
  status: z.enum(pageStatuses).optional().default("draft"),
  isFeatured: z.boolean().optional().default(false),
  sortOrder: z.number().min(0, "Sort order cannot be negative").optional().default(0)
});

export const createPageSchema = z.object({
  body: pageBodySchema
});

export const listPagesSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    search: z.string().trim().max(120).optional(),
    status: z.enum(pageStatuses).optional(),
    isFeatured: booleanQuerySchema,
    sortBy: z.enum(["createdAt", "updatedAt", "title", "sortOrder"]).optional().default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).optional().default("desc")
  })
});

export const getPageByIdSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid page ID")
  })
});

export const getPageBySlugSchema = z.object({
  params: z.object({
    slug: slugSchema
  })
});

export const updatePageSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid page ID")
  }),
  body: pageBodySchema.partial().refine((body) => Object.keys(body).length > 0, {
    message: "At least one page field is required"
  })
});

export const updatePageStatusSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid page ID")
  }),
  body: z.object({
    status: z.enum(pageStatuses, {
      required_error: "Page status is required",
      invalid_type_error: "Page status is invalid"
    })
  })
});

export type CreatePageInput = z.infer<typeof createPageSchema>["body"];
export type ListPagesQuery = z.infer<typeof listPagesSchema>["query"];
export type UpdatePageInput = z.infer<typeof updatePageSchema>["body"];
export type UpdatePageStatusInput = z.infer<typeof updatePageStatusSchema>["body"];
