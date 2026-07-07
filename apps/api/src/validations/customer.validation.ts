import { z } from "zod";
import { customerProfileStatuses } from "../models/customerProfile.model.js";
import { paginationQuerySchema } from "../validators/common.validation.js";

const objectIdRegex = /^[a-f\d]{24}$/i;

const tagsSchema = z.array(z.string().trim().min(1)).optional();

export const listCustomersSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    search: z.string().trim().max(120).optional(),
    status: z.enum(customerProfileStatuses).optional(),
    isActive: z.enum(["true", "false"]).transform((value) => value === "true").optional(),
    tag: z.string().trim().optional(),
    sortBy: z.enum(["createdAt", "updatedAt", "lastLoginAt", "name", "email"]).optional().default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).optional().default("desc")
  })
});

export const customerIdSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid customer ID")
  })
});

export const customerEmailSchema = z.object({
  params: z.object({
    email: z.string().trim().email("Customer email must be valid").transform((email) => email.toLowerCase())
  })
});

export const updateCustomerSchema = z.object({
  params: customerIdSchema.shape.params,
  body: z.object({
    phone: z.string().trim().optional(),
    tags: tagsSchema,
    internalNotes: z.string().trim().optional(),
    lastContactedAt: z.coerce.date().nullable().optional()
  }).refine((body) => Object.keys(body).length > 0, {
    message: "At least one customer field is required"
  })
});

export const updateCustomerStatusSchema = z.object({
  params: customerIdSchema.shape.params,
  body: z.object({
    status: z.enum(customerProfileStatuses, { required_error: "Customer status is required" }),
    reason: z.string().trim().optional().default("")
  })
});

export const customerActivitySchema = z.object({
  params: customerIdSchema.shape.params,
  query: z.object({
    limit: z.coerce.number().int().positive().max(50).optional().default(10)
  })
});

export const customerSummarySchema = z.object({
  query: z.object({
    dateFrom: z.coerce.date().optional(),
    dateTo: z.coerce.date().optional()
  })
});

export const customerMeSchema = z.object({
  query: z.object({
    limit: z.coerce.number().int().positive().max(25).optional().default(10)
  })
});

export type ListCustomersQuery = z.infer<typeof listCustomersSchema>["query"];
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>["body"];
export type UpdateCustomerStatusInput = z.infer<typeof updateCustomerStatusSchema>["body"];
export type CustomerActivityQuery = z.infer<typeof customerActivitySchema>["query"];
export type CustomerSummaryQuery = z.infer<typeof customerSummarySchema>["query"];
export type CustomerMeQuery = z.infer<typeof customerMeSchema>["query"];
