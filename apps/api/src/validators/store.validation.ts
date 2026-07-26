import { z } from "zod";
import { storePlans, storeStatuses } from "../models/store.model.js";
import { paginationQuerySchema } from "./common.validation.js";

const storeSlugSchema = z
  .string({
    required_error: "Store slug is required",
    invalid_type_error: "Store slug must be a string"
  })
  .trim()
  .min(2, "Store slug must be at least 2 characters")
  .max(63, "Store slug must be at most 63 characters")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase words separated by hyphens (subdomain-safe)");

export const createStoreSchema = z.object({
  body: z.object({
    name: z
      .string({
        required_error: "Store name is required",
        invalid_type_error: "Store name must be a string"
      })
      .trim()
      .min(2, "Store name must be at least 2 characters")
      .max(120, "Store name must be at most 120 characters"),
    slug: storeSlugSchema,
    plan: z.enum(storePlans).optional().default("free")
  })
});

export const listStoresSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    status: z.enum(storeStatuses).optional()
  })
});

export const getStoreBySlugSchema = z.object({
  params: z.object({
    slug: storeSlugSchema
  })
});

export type CreateStoreInput = z.infer<typeof createStoreSchema>["body"];
export type ListStoresQuery = z.infer<typeof listStoresSchema>["query"];
