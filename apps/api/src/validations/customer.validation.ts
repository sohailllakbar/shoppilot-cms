import { z } from "zod";
import { paginationQuerySchema } from "../validators/common.validation.js";

export const listCustomersSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    search: z.string().trim().max(120).optional(),
    /** again: two orders or more. none: an account, but nothing bought. */
    show: z.enum(["all", "again", "none"]).optional().default("all"),
    sort: z.enum(["recent", "spent", "orders", "name"]).optional().default("recent")
  })
});

export const customerEmailSchema = z.object({
  params: z.object({
    /** Or the digits of a phone, for somebody who never gave an email. See utils/person.ts. */
    email: z.string().trim().toLowerCase().pipe(z.string().email("Customer email must be valid").or(z.string().regex(/^\d{7,10}$/, "Customer email must be valid")))
  })
});

export const updateCustomerSchema = z.object({
  params: customerEmailSchema.shape.params,
  body: z.object({
    phone: z.string().trim().max(40, "This phone number is too long").optional(),
    tags: z.array(z.string().trim().min(1).max(40, "A tag can have 40 letters")).max(20, "You can use up to 20 tags").optional(),
    notes: z.string().trim().max(5000, "These notes are too long").optional(),
    /** Only for people with an account: they cannot sign in any more. */
    isBlocked: z.boolean().optional(),
    /** They said that they do not want messages which they did not ask for. */
    noMessages: z.boolean().optional()
  }).refine((body) => Object.keys(body).length > 0, { message: "Nothing to change" })
});

export const customerMeSchema = z.object({
  query: z.object({
    limit: z.coerce.number().int().positive().max(25).optional().default(10)
  })
});

export type ListCustomersQuery = z.infer<typeof listCustomersSchema>["query"];
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>["body"];
export type CustomerMeQuery = z.infer<typeof customerMeSchema>["query"];
