import { z } from "zod";
import { booleanQuerySchema, paginationQuerySchema } from "./common.validation.js";

const categoryBodySchema = z.object({
  name: z
    .string({
      required_error: "Category name is required",
      invalid_type_error: "Category name must be a string"
    })
    .trim()
    .min(2, "Category name must be at least 2 characters")
    .max(120, "Category name must be at most 120 characters"),
  slug: z
    .string({
      required_error: "Category slug is required",
      invalid_type_error: "Category slug must be a string"
    })
    .trim()
    .min(2, "Category slug must be at least 2 characters")
    .max(140, "Category slug must be at most 140 characters")
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase words separated by hyphens"),
  description: z.string().trim().max(1000).optional().default(""),
  image: z.string().trim().url().or(z.literal("")).optional().default(""),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.number().int().min(0).optional().default(0)
});

export const createCategorySchema = z.object({
  body: categoryBodySchema
});

export const updateCategorySchema = z.object({
  params: z.object({
    id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid category ID")
  }),
  body: categoryBodySchema.partial().refine((body) => Object.keys(body).length > 0, {
    message: "At least one category field is required"
  })
});

export const getCategoryByIdSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid category ID")
  })
});

export const listCategoriesSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    search: z.string().trim().min(1).max(120).optional(),
    isActive: booleanQuerySchema
  })
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>["body"];
export type ListCategoriesQuery = z.infer<typeof listCategoriesSchema>["query"];
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>["body"];
