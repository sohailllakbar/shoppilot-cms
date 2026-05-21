import { z } from "zod";
import { objectIdSchema, paginationQuerySchema } from "./common.validation.js";

const categoryBodySchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(140)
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
    id: objectIdSchema
  }),
  body: categoryBodySchema.partial().refine((body) => Object.keys(body).length > 0, {
    message: "At least one category field is required"
  })
});

export const getCategoryByIdSchema = z.object({
  params: z.object({
    id: objectIdSchema
  })
});

export const listCategoriesSchema = z.object({
  query: z.object(paginationQuerySchema)
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>["body"];
export type ListCategoriesQuery = z.infer<typeof listCategoriesSchema>["query"];
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>["body"];
