import { z } from "zod";
import {
  contactMessageCategories,
  contactMessagePriorities,
  contactMessageSources,
  contactMessageStatuses,
  contactMessageTypes
} from "../models/contactMessage.model.js";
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

const optionalObjectIdSchema = (message: string) =>
  z.string().trim().regex(objectIdRegex, message).nullable().optional();

const optionalString = z.string().trim().optional();

export const createContactMessageSchema = z.object({
  body: z.object({
    name: z
      .string({
        required_error: "Name is required",
        invalid_type_error: "Name must be a string"
      })
      .trim()
      .min(2, "Name must be at least 2 characters"),
    email: emailSchema,
    phone: optionalString.default(""),
    subject: z
      .string({
        required_error: "Subject is required",
        invalid_type_error: "Subject must be a string"
      })
      .trim()
      .min(3, "Subject must be at least 3 characters")
      .max(200, "Subject cannot be more than 200 characters"),
    message: z
      .string({
        required_error: "Message is required",
        invalid_type_error: "Message must be a string"
      })
      .trim()
      .min(10, "Message must be at least 10 characters")
      .max(5000, "Message cannot be more than 5000 characters"),
    type: z.enum(contactMessageTypes).optional().default("contact"),
    category: z.enum(contactMessageCategories).optional().default("general"),
    priority: z.enum(contactMessagePriorities).optional().default("normal"),
    orderId: optionalObjectIdSchema("Invalid order ID").default(null),
    productId: optionalObjectIdSchema("Invalid product ID").default(null),
    source: z.enum(contactMessageSources).optional().default("website_contact_form")
  })
});

export const listContactMessagesSchema = z.object({
  query: z
    .object({
      ...paginationQuerySchema,
      search: z.string().trim().max(120).optional(),
      status: z.enum(contactMessageStatuses).optional(),
      /** Still to answer, answered, or spam. `status` is more exact and wins. */
      folder: z.enum(["open", "answered", "spam"]).optional(),
      priority: z.enum(contactMessagePriorities).optional(),
      type: z.enum(contactMessageTypes).optional(),
      category: z.enum(contactMessageCategories).optional(),
      isRead: booleanQuerySchema,
      assignedTo: z.string().trim().regex(objectIdRegex, "Invalid assigned user ID").optional(),
      source: z.enum(contactMessageSources).optional(),
      sortBy: z.enum(["createdAt", "updatedAt", "subject", "priority", "status"]).optional().default("createdAt"),
      sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
      dateFrom: z.coerce.date().optional(),
      dateTo: z.coerce.date().optional()
    })
    .refine((query) => !query.dateFrom || !query.dateTo || query.dateFrom <= query.dateTo, {
      path: ["dateTo"],
      message: "Date to must be after date from"
    })
});

export const getContactMessageByIdSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid contact message ID")
  })
});

export const updateContactMessageSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid contact message ID")
  }),
  body: z
    .object({
      subject: z.string().trim().min(3, "Subject must be at least 3 characters").max(200, "Subject cannot be more than 200 characters").optional(),
      category: z.enum(contactMessageCategories).optional(),
      type: z.enum(contactMessageTypes).optional(),
      adminNotes: optionalString,
      responseMessage: optionalString,
      assignedTo: optionalObjectIdSchema("Invalid assigned user ID")
    })
    .refine((body) => Object.keys(body).length > 0, {
      message: "At least one contact message field is required"
    })
});

export const updateContactMessageStatusSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid contact message ID")
  }),
  body: z.object({
    status: z.enum(contactMessageStatuses, {
      required_error: "Contact message status is required",
      invalid_type_error: "Contact message status is invalid"
    })
  })
});

export const updateContactMessagePrioritySchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid contact message ID")
  }),
  body: z.object({
    priority: z.enum(contactMessagePriorities, {
      required_error: "Contact message priority is required",
      invalid_type_error: "Contact message priority is invalid"
    })
  })
});

export const assignContactMessageSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid contact message ID")
  }),
  body: z.object({
    assignedTo: optionalObjectIdSchema("Invalid assigned user ID").default(null)
  })
});

export const markContactMessageReadSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid contact message ID")
  }),
  body: z.object({
    isRead: z.boolean().optional().default(true)
  })
});

export type CreateContactMessageInput = z.infer<typeof createContactMessageSchema>["body"];
export type ListContactMessagesQuery = z.infer<typeof listContactMessagesSchema>["query"];
export type UpdateContactMessageInput = z.infer<typeof updateContactMessageSchema>["body"];
export type UpdateContactMessageStatusInput = z.infer<typeof updateContactMessageStatusSchema>["body"];
export type UpdateContactMessagePriorityInput = z.infer<typeof updateContactMessagePrioritySchema>["body"];
export type AssignContactMessageInput = z.infer<typeof assignContactMessageSchema>["body"];
export type MarkContactMessageReadInput = z.infer<typeof markContactMessageReadSchema>["body"];
