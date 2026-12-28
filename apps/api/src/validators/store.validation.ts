import { z } from "zod";
import { auditLogActions } from "../models/auditLog.model.js";
import { storeLookIds, storeTypeIds } from "../models/settings.model.js";
import { storePlans, storeStatuses } from "../models/store.model.js";
import { staffTiers } from "../models/user.model.js";
import { places } from "../shopKits/places.js";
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

/** Addresses that a server needs for itself, such as admin.example.com. */
const reservedSlugs = ["www", "admin", "api", "app", "mail", "cdn", "static", "assets"];
const newStoreSlugSchema = storeSlugSchema.refine((slug) => !reservedSlugs.includes(slug), "This address is not free for a store. Please choose another one");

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
    slug: newStoreSlugSchema,
    plan: z.enum(storePlans).optional().default("free"),
    // Defaults to true so the existing one-step "create store + hand over
    // admin credentials" flow keeps working unchanged. Set to false to
    // create the store as "pending" instead — its admins can't sign in and
    // its storefront won't resolve until a platform admin explicitly
    // activates it from the store detail page, a deliberate review step
    // before a new client goes live.
    activateImmediately: z.boolean().optional().default(true)
  })
});

const colourSchema = z.string({ required_error: "Please choose the colours" }).regex(/^#[0-9a-f]{6}$/i, "A colour looks like #1a2b3c");

export const openShopSchema = z.object({
  body: createStoreSchema.shape.body.extend({
    type: z.enum(storeTypeIds, { errorMap: () => ({ message: "Please choose what the shop sells" }) }),
    look: z.enum(storeLookIds, { errorMap: () => ({ message: "Please choose a look" }) }),
    primaryColor: colourSchema,
    secondaryColor: colourSchema,
    country: z.string().refine((country) => places.some((place) => place.country === country), "Please choose a country from the list"),
    phone: z.string().trim().max(40, "The phone number is too long").optional().default(""),
    email: z.union([z.literal(""), z.string().trim().toLowerCase().email("Please check the email address for customers")]).optional().default(""),
    owner: z.object({
      name: z.string({ required_error: "Please write the name of the owner" }).trim().min(2, "Please write the name of the owner").max(100, "The name of the owner is too long"),
      email: z.string({ required_error: "Please write the email of the owner" }).trim().toLowerCase().email("Please check the email address of the owner")
    })
  })
});

/** The file itself is the body, so everything else stands in the address. */
export const openCopySchema = z.object({
  query: z.object({
    name: createStoreSchema.shape.body.shape.name,
    slug: newStoreSlugSchema,
    /** Also the customers, orders and people, not only the shop itself. */
    withLife: z.enum(["true", "false"]).default("true").transform((value) => value === "true")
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

export const createStoreAdminSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid store ID")
  }),
  body: z.object({
    name: z
      .string({
        required_error: "Admin name is required",
        invalid_type_error: "Admin name must be a string"
      })
      .trim()
      .min(2, "Admin name must be at least 2 characters")
      .max(100, "Admin name must be at most 100 characters"),
    email: z
      .string({
        required_error: "Admin email is required",
        invalid_type_error: "Admin email must be a string"
      })
      .trim()
      .email("Invalid email address")
      .toLowerCase(),
    password: z
      .string({
        required_error: "Admin password is required",
        invalid_type_error: "Admin password must be a string"
      })
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password must be at most 128 characters"),
    // Defaults to "owner" (the pre-RBAC, unrestricted behavior) so existing
    // callers — the platform console's "create this store's first admin"
    // flow, which predates staff tiers — keep working unchanged. A real
    // "invite staff" flow picks a narrower tier explicitly.
    staffTier: z.enum(staffTiers).optional().default("owner")
  })
});

const storeIdParamSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid store ID")
});

export const storeIdSchema = z.object({
  params: storeIdParamSchema
});

export const updateStoreSchema = z.object({
  params: storeIdParamSchema,
  body: z
    .object({
      name: z.string().trim().min(2, "Store name must be at least 2 characters").max(120).optional(),
      plan: z.enum(storePlans).optional(),
      status: z.enum(storeStatuses).optional()
    })
    .refine((body) => Object.keys(body).length > 0, { message: "At least one field is required" })
});

export const deleteStoreSchema = z.object({
  params: storeIdParamSchema,
  body: z.object({
    confirmSlug: z.string({ required_error: "Confirmation slug is required" }).trim()
  })
});

export const resetStoreAdminPasswordSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid store ID"),
    adminId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid admin ID")
  })
});

export const impersonateStoreSchema = z.object({
  params: storeIdParamSchema,
  body: z.object({
    // Optional — omit to impersonate that store's earliest-created active admin.
    adminId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid admin ID").optional()
  })
});

export const listAuditLogsSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    storeId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid store ID").optional(),
    action: z.enum(auditLogActions).optional()
  })
});

export type OpenCopyInput = z.infer<typeof openCopySchema>["query"];
export type CreateStoreInput = z.infer<typeof createStoreSchema>["body"];
export type OpenShopInput = z.infer<typeof openShopSchema>["body"];
export type ListStoresQuery = z.infer<typeof listStoresSchema>["query"];
export type CreateStoreAdminInput = z.infer<typeof createStoreAdminSchema>["body"];
export type UpdateStoreInput = z.infer<typeof updateStoreSchema>["body"];
export type DeleteStoreInput = z.infer<typeof deleteStoreSchema>["body"];
export type ImpersonateStoreInput = z.infer<typeof impersonateStoreSchema>["body"];
export type ListAuditLogsQuery = z.infer<typeof listAuditLogsSchema>["query"];
