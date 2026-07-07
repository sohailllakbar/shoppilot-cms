import { z } from "zod";
import { navigationLinkTypes, navigationLocations } from "../models/navigation.model.js";
import { booleanQuerySchema, paginationQuerySchema } from "../validators/common.validation.js";

const objectIdRegex = /^[a-f\d]{24}$/i;
const optionalParentId = z.string().trim().regex(objectIdRegex, "Invalid parent navigation ID").nullable().optional();

const navigationBodySchema = z.object({
  label: z.string({ required_error: "Navigation label is required" }).trim().min(1, "Navigation label is required"),
  location: z.enum(navigationLocations).optional().default("header"),
  linkType: z.enum(navigationLinkTypes).optional().default("custom"),
  linkValue: z.string({ required_error: "Navigation link value is required" }).trim().min(1, "Navigation link value is required"),
  parentId: optionalParentId.default(null),
  sortOrder: z.number().min(0, "Sort order cannot be negative").optional().default(0),
  isActive: z.boolean().optional().default(true),
  opensInNewTab: z.boolean().optional().default(false)
});

export const createNavigationItemSchema = z.object({
  body: navigationBodySchema
});

export const listNavigationItemsSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    location: z.enum(navigationLocations).optional(),
    search: z.string().trim().max(120).optional(),
    isActive: booleanQuerySchema,
    parentId: z.string().trim().regex(objectIdRegex, "Invalid parent navigation ID").optional(),
    sortBy: z.enum(["createdAt", "updatedAt", "label", "sortOrder"]).optional().default("sortOrder"),
    sortOrder: z.enum(["asc", "desc"]).optional().default("asc")
  })
});

export const listActiveNavigationSchema = z.object({
  query: z.object({
    location: z.enum(navigationLocations).optional().default("header")
  })
});

export const navigationItemIdSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid navigation item ID")
  })
});

export const updateNavigationItemSchema = z.object({
  params: navigationItemIdSchema.shape.params,
  body: navigationBodySchema.partial().refine((body) => Object.keys(body).length > 0, {
    message: "At least one navigation field is required"
  })
});

export const updateNavigationItemStatusSchema = z.object({
  params: navigationItemIdSchema.shape.params,
  body: z.object({
    isActive: z.boolean({ required_error: "Navigation status is required" })
  })
});

export type CreateNavigationItemInput = z.infer<typeof createNavigationItemSchema>["body"];
export type ListNavigationItemsQuery = z.infer<typeof listNavigationItemsSchema>["query"];
export type ListActiveNavigationQuery = z.infer<typeof listActiveNavigationSchema>["query"];
export type UpdateNavigationItemInput = z.infer<typeof updateNavigationItemSchema>["body"];
export type UpdateNavigationItemStatusInput = z.infer<typeof updateNavigationItemStatusSchema>["body"];
