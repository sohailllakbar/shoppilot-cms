import { z } from "zod";
import { faqCategories } from "../models/faq.model.js";
import { booleanQuerySchema, paginationQuerySchema } from "../validators/common.validation.js";

const objectIdRegex = /^[a-f\d]{24}$/i;

const slugSchema = z
  .string({
    invalid_type_error: "FAQ slug must be a string"
  })
  .trim()
  .min(1, "FAQ slug cannot be empty")
  .transform((slug) => slug.toLowerCase())
  .refine((slug) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug), {
    message: "FAQ slug must be URL friendly"
  });

const faqBodySchema = z.object({
  question: z
    .string({
      required_error: "FAQ question is required",
      invalid_type_error: "FAQ question must be a string"
    })
    .trim()
    .min(1, "FAQ question is required")
    .min(3, "FAQ question must be at least 3 characters"),
  answer: z
    .string({
      required_error: "FAQ answer is required",
      invalid_type_error: "FAQ answer must be a string"
    })
    .trim()
    .min(1, "FAQ answer is required"),
  slug: slugSchema.optional(),
  category: z.enum(faqCategories).optional().default("general"),
  tags: z.array(z.string().trim().min(1, "FAQ tag cannot be empty")).optional().default([]),
  isActive: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  sortOrder: z.number().min(0, "Sort order cannot be negative").optional().default(0)
});

export const createFAQSchema = z.object({
  body: faqBodySchema
});

export const listFAQsSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    category: z.enum(faqCategories).optional(),
    isActive: booleanQuerySchema,
    isFeatured: booleanQuerySchema,
    sortBy: z.enum(["createdAt", "updatedAt", "question", "sortOrder"]).optional().default("sortOrder"),
    sortOrder: z.enum(["asc", "desc"]).optional().default("asc")
  })
});

export const listActiveFAQsSchema = z.object({
  query: z.object({
    category: z.enum(faqCategories).optional(),
    isFeatured: booleanQuerySchema,
    limit: z.coerce.number().int().positive().max(100).default(20)
  })
});

export const getFAQByIdSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid FAQ ID")
  })
});

export const updateFAQSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid FAQ ID")
  }),
  body: faqBodySchema.partial().refine((body) => Object.keys(body).length > 0, {
    message: "At least one FAQ field is required"
  })
});

export const updateFAQStatusSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid FAQ ID")
  }),
  body: z.object({
    isActive: z.boolean({
      required_error: "FAQ status is required",
      invalid_type_error: "FAQ status must be a boolean"
    })
  })
});

export type CreateFAQInput = z.infer<typeof createFAQSchema>["body"];
export type ListFAQsQuery = z.infer<typeof listFAQsSchema>["query"];
export type ListActiveFAQsQuery = z.infer<typeof listActiveFAQsSchema>["query"];
export type UpdateFAQInput = z.infer<typeof updateFAQSchema>["body"];
export type UpdateFAQStatusInput = z.infer<typeof updateFAQStatusSchema>["body"];
