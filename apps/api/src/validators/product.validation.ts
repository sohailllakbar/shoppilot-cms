import { z } from "zod";
import { booleanQuerySchema, objectIdSchema, paginationQuerySchema } from "./common.validation.js";

const optionalStringArraySchema = z.array(z.string().trim().min(1).max(80)).optional().default([]);

const productBodySchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(180)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase words separated by hyphens"),
  description: z.string().trim().max(5000).optional().default(""),
  shortDescription: z.string().trim().max(500).optional().default(""),
  category: objectIdSchema,
  price: z.number().min(0),
  discountPrice: z.number().min(0).nullable().optional().default(null),
  images: z.array(z.string().trim().url()).optional().default([]),
  sizes: optionalStringArraySchema,
  colors: optionalStringArraySchema,
  stock: z.number().int().min(0).optional().default(0),
  sku: z.string().trim().min(2).max(120),
  tags: optionalStringArraySchema,
  isFeatured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  saleLabel: z.string().trim().max(80).optional().default(""),
  metaTitle: z.string().trim().max(160).optional().default(""),
  metaDescription: z.string().trim().max(300).optional().default("")
});

const createProductBodySchema = productBodySchema.refine(
  (body) => body.discountPrice === null || body.discountPrice <= body.price,
  {
    message: "Discount price cannot be greater than price",
    path: ["discountPrice"]
  }
);

const updateProductBodySchema = productBodySchema.partial().refine((body) => Object.keys(body).length > 0, {
  message: "At least one product field is required"
});

export const createProductSchema = z.object({
  body: createProductBodySchema
});

export const updateProductSchema = z.object({
  params: z.object({
    id: objectIdSchema
  }),
  body: updateProductBodySchema
});

export const getProductByIdSchema = z.object({
  params: z.object({
    id: objectIdSchema
  })
});

export const listProductsSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    category: objectIdSchema.optional(),
    isActive: booleanQuerySchema,
    isFeatured: booleanQuerySchema
  })
});

export type CreateProductInput = z.infer<typeof createProductSchema>["body"];
export type ListProductsQuery = z.infer<typeof listProductsSchema>["query"];
export type UpdateProductInput = z.infer<typeof updateProductSchema>["body"];
