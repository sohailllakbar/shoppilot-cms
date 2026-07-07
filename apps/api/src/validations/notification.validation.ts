import { z } from "zod";
import {
  notificationCategories,
  notificationEntityTypes,
  notificationPriorities,
  notificationRecipientTypes,
  notificationTypes
} from "../models/notification.model.js";
import { booleanQuerySchema, paginationQuerySchema } from "../validators/common.validation.js";

const objectIdRegex = /^[a-f\d]{24}$/i;

const optionalObjectIdSchema = (message: string) =>
  z.string().trim().regex(objectIdRegex, message).nullable().optional();

const metadataSchema = z.record(z.unknown()).optional().default({});

const recipientRules = (body: {
  recipientType?: string;
  recipient?: string | null;
  roles?: string[];
}) => {
  if (body.recipientType === "specific_user") {
    return Boolean(body.recipient);
  }

  if (body.recipientType === "role_based") {
    return Boolean(body.roles?.length);
  }

  return true;
};

const notificationBodySchema = z.object({
  title: z
    .string({
      required_error: "Notification title is required",
      invalid_type_error: "Notification title must be a string"
    })
    .trim()
    .min(3, "Notification title must be at least 3 characters")
    .max(120, "Notification title cannot be more than 120 characters"),
  message: z
    .string({
      required_error: "Notification message is required",
      invalid_type_error: "Notification message must be a string"
    })
    .trim()
    .min(3, "Notification message must be at least 3 characters")
    .max(1000, "Notification message cannot be more than 1000 characters"),
  type: z.enum(notificationTypes).optional().default("info"),
  category: z.enum(notificationCategories).optional().default("system"),
  priority: z.enum(notificationPriorities).optional().default("normal"),
  recipientType: z.enum(notificationRecipientTypes).optional().default("all_admins"),
  recipient: optionalObjectIdSchema("Invalid recipient user ID").default(null),
  roles: z.array(z.string().trim().min(1, "Role cannot be empty")).optional().default([]),
  actionUrl: z.string().trim().optional().default(""),
  actionLabel: z.string().trim().optional().default(""),
  entityType: z.enum(notificationEntityTypes).nullable().optional().default(null),
  entityId: optionalObjectIdSchema("Invalid entity ID").default(null),
  metadata: metadataSchema,
  expiresAt: z.coerce.date().nullable().optional().default(null)
});

export const createNotificationSchema = z.object({
  body: notificationBodySchema.refine(recipientRules, {
    message: "Recipient or roles are required for the selected recipient type"
  })
});

export const listNotificationsSchema = z.object({
  query: z
    .object({
      ...paginationQuerySchema,
      search: z.string().trim().max(120).optional(),
      type: z.enum(notificationTypes).optional(),
      category: z.enum(notificationCategories).optional(),
      priority: z.enum(notificationPriorities).optional(),
      isRead: booleanQuerySchema,
      recipientType: z.enum(notificationRecipientTypes).optional(),
      recipient: z.string().trim().regex(objectIdRegex, "Invalid recipient user ID").optional(),
      role: z.string().trim().optional(),
      entityType: z.enum(notificationEntityTypes).optional(),
      includeExpired: booleanQuerySchema.default("false"),
      sortBy: z.enum(["createdAt", "updatedAt", "title", "priority"]).optional().default("createdAt"),
      sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
      dateFrom: z.coerce.date().optional(),
      dateTo: z.coerce.date().optional()
    })
    .refine((query) => !query.dateFrom || !query.dateTo || query.dateFrom <= query.dateTo, {
      path: ["dateTo"],
      message: "Date to must be after date from"
    })
});

export const listMyNotificationsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
    isRead: booleanQuerySchema,
    category: z.enum(notificationCategories).optional(),
    priority: z.enum(notificationPriorities).optional(),
    includeExpired: booleanQuerySchema.default("false")
  })
});

export const listUnreadNotificationsSchema = z.object({
  query: z.object({
    limit: z.coerce.number().int().positive().max(100).default(20),
    category: z.enum(notificationCategories).optional(),
    priority: z.enum(notificationPriorities).optional()
  })
});

export const getNotificationByIdSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid notification ID")
  })
});

export const updateNotificationSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid notification ID")
  }),
  body: notificationBodySchema
    .partial()
    .refine((body) => Object.keys(body).length > 0, {
      message: "At least one notification field is required"
    })
    .refine(recipientRules, {
      message: "Recipient or roles are required for the selected recipient type"
    })
});

export const clearReadNotificationsSchema = z.object({
  query: z.object({
    scope: z.enum(["my", "all"]).optional().default("my")
  })
});

export const markAllNotificationsReadSchema = z.object({
  query: z.object({
    includeExpired: booleanQuerySchema.default("false")
  })
});

export type CreateNotificationInput = z.infer<typeof createNotificationSchema>["body"];
export type ListNotificationsQuery = z.infer<typeof listNotificationsSchema>["query"];
export type ListMyNotificationsQuery = z.infer<typeof listMyNotificationsSchema>["query"];
export type ListUnreadNotificationsQuery = z.infer<typeof listUnreadNotificationsSchema>["query"];
export type UpdateNotificationInput = z.infer<typeof updateNotificationSchema>["body"];
export type ClearReadNotificationsQuery = z.infer<typeof clearReadNotificationsSchema>["query"];
export type MarkAllNotificationsReadQuery = z.infer<typeof markAllNotificationsReadSchema>["query"];
