import { z } from "zod";
import { subscriberSources, subscriberStatuses } from "../models/newsletter.model.js";
import { booleanQuerySchema, paginationQuerySchema } from "../validators/common.validation.js";

const objectIdRegex = /^[a-f\d]{24}$/i;

const emailSchema = z
  .string({
    required_error: "Valid email is required",
    invalid_type_error: "Email must be a string"
  })
  .trim()
  .email("Valid email is required")
  .transform((email) => email.toLowerCase());

const optionalString = z.string().trim().optional();

const stringArraySchema = z.array(z.string().trim().min(1, "Value cannot be empty")).optional().default([]);

export const subscribeNewsletterSchema = z.object({
  body: z.object({
    email: emailSchema,
    name: optionalString.default(""),
    phone: optionalString.default(""),
    source: z.enum(subscriberSources).optional().default("website_footer"),
    interests: stringArraySchema,
    tags: stringArraySchema,
    acceptsMarketing: z.boolean().optional().default(true)
  })
});

export const listSubscribersSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    search: z.string().trim().max(120).optional(),
    status: z.enum(subscriberStatuses).optional(),
    source: z.enum(subscriberSources).optional(),
    acceptsMarketing: booleanQuerySchema,
    sortBy: z.enum(["createdAt", "updatedAt", "email", "subscribedAt"]).optional().default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).optional().default("desc")
  })
});

export const listActiveSubscribersSchema = z.object({
  query: z.object({
    // The whole list at once: the owner takes it to the program that sends the emails.
    limit: z.coerce.number().int().positive().max(10_000).default(20),
    source: z.enum(subscriberSources).optional(),
    search: z.string().trim().optional()
  })
});

export const getSubscriberByIdSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid subscriber ID")
  })
});

export const updateSubscriberSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid subscriber ID")
  }),
  body: z
    .object({
      name: optionalString,
      phone: optionalString,
      source: z.enum(subscriberSources).optional(),
      interests: z.array(z.string().trim().min(1, "Interest cannot be empty")).optional(),
      tags: z.array(z.string().trim().min(1, "Tag cannot be empty")).optional(),
      acceptsMarketing: z.boolean().optional()
    })
    .refine((body) => Object.keys(body).length > 0, {
      message: "At least one subscriber field is required"
    })
});

export const updateSubscriberStatusSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid subscriber ID")
  }),
  body: z.object({
    status: z.enum(subscriberStatuses, {
      required_error: "Subscriber status is required",
      invalid_type_error: "Subscriber status is invalid"
    }),
    unsubscribeReason: optionalString,
    acceptsMarketing: z.boolean().optional()
  })
});

export const unsubscribeNewsletterSchema = z.object({
  body: z.object({
    email: emailSchema,
    unsubscribeReason: optionalString.default("")
  })
});

export type SubscribeNewsletterInput = z.infer<typeof subscribeNewsletterSchema>["body"];
export type ListSubscribersQuery = z.infer<typeof listSubscribersSchema>["query"];
export type ListActiveSubscribersQuery = z.infer<typeof listActiveSubscribersSchema>["query"];
export type UpdateSubscriberInput = z.infer<typeof updateSubscriberSchema>["body"];
export type UpdateSubscriberStatusInput = z.infer<typeof updateSubscriberStatusSchema>["body"];
export type UnsubscribeNewsletterInput = z.infer<typeof unsubscribeNewsletterSchema>["body"];
