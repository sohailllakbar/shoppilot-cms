import type { QueryFilter, SortOrder } from "mongoose";
import {
  NotificationModel,
  type Notification,
  type notificationCategories,
  type notificationEntityTypes,
  type notificationPriorities,
  type notificationTypes
} from "../models/notification.model.js";
import { ApiError } from "../utils/api-error.js";
import { logger } from "../utils/logger.js";
import type {
  ClearReadNotificationsQuery,
  CreateNotificationInput,
  ListMyNotificationsQuery,
  ListNotificationsQuery,
  ListUnreadNotificationsQuery,
  MarkAllNotificationsReadQuery,
  UpdateNotificationInput
} from "../validations/notification.validation.js";
import { pushNews } from "./push.service.js";

type AuthContext = {
  userId: string;
  role: string;
};

const populateNotificationRelations = [
  { path: "recipient", select: "name email role" },
  { path: "createdBy", select: "name email role" },
  { path: "updatedBy", select: "name email role" }
];

const activeExpiryFilter = () => {
  const now = new Date();

  return { $or: [{ expiresAt: null }, { expiresAt: { $gte: now } }] };
};

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const relevantNotificationFilter = (auth: AuthContext): QueryFilter<Notification> => ({
  $or: [
    { recipientType: "all_admins" },
    { recipientType: "specific_user", recipient: auth.userId },
    { recipientType: "role_based", roles: auth.role }
  ]
});

const buildSearchFilter = (search?: string) => {
  if (!search) {
    return {};
  }

  const searchPattern = new RegExp(escapeRegex(search), "i");

  return {
    $or: [
      { title: searchPattern },
      { message: searchPattern },
      { type: searchPattern },
      { category: searchPattern },
      { priority: searchPattern },
      { actionLabel: searchPattern },
      { actionUrl: searchPattern }
    ]
  };
};

const buildListFilter = (query: ListNotificationsQuery): QueryFilter<Notification> => {
  const filters: QueryFilter<Notification>[] = [buildSearchFilter(query.search)];

  if (!query.includeExpired) {
    filters.push(activeExpiryFilter());
  }

  const exactFilter: QueryFilter<Notification> = {};

  if (query.type) exactFilter.type = query.type;
  if (query.category) exactFilter.category = query.category;
  if (query.priority) exactFilter.priority = query.priority;
  if (typeof query.isRead === "boolean") exactFilter.isRead = query.isRead;
  if (query.recipientType) exactFilter.recipientType = query.recipientType;
  if (query.recipient) exactFilter.recipient = query.recipient;
  if (query.role) exactFilter.roles = query.role;
  if (query.entityType) exactFilter.entityType = query.entityType;

  if (query.dateFrom || query.dateTo) {
    exactFilter.createdAt = {
      ...(query.dateFrom ? { $gte: query.dateFrom } : {}),
      ...(query.dateTo ? { $lte: query.dateTo } : {})
    };
  }

  filters.push(exactFilter);

  return { $and: filters };
};

const buildMyFilter = (
  auth: AuthContext,
  query: ListMyNotificationsQuery | ListUnreadNotificationsQuery,
  forceUnread = false,
  includeExpired = false
): QueryFilter<Notification> => {
  const filters: QueryFilter<Notification>[] = [relevantNotificationFilter(auth)];

  if (!includeExpired) {
    filters.push(activeExpiryFilter());
  }

  const exactFilter: QueryFilter<Notification> = {};

  if ("isRead" in query && typeof query.isRead === "boolean") exactFilter.isRead = query.isRead;
  if (forceUnread) exactFilter.isRead = false;
  if (query.category) exactFilter.category = query.category;
  if (query.priority) exactFilter.priority = query.priority;

  filters.push(exactFilter);

  return { $and: filters };
};

const buildNotificationSort = (query: Pick<ListNotificationsQuery, "sortBy" | "sortOrder">): Record<string, SortOrder> => ({
  [query.sortBy]: query.sortOrder === "asc" ? 1 : -1
});

const getSummary = async (filter: QueryFilter<Notification>) => {
  const [total, unread, read, urgent, high] = await Promise.all([
    NotificationModel.countDocuments(filter),
    NotificationModel.countDocuments({ $and: [filter, { isRead: false }] }),
    NotificationModel.countDocuments({ $and: [filter, { isRead: true }] }),
    NotificationModel.countDocuments({ $and: [filter, { priority: "urgent" }] }),
    NotificationModel.countDocuments({ $and: [filter, { priority: "high" }] })
  ]);

  return { total, unread, read, urgent, high };
};

export const createNotification = async (input: CreateNotificationInput, createdBy: string) => {
  return NotificationModel.create({
    ...input,
    isRead: false,
    readAt: null,
    createdBy,
    updatedBy: createdBy
  });
};

export type SystemNotificationInput = {
  title: string;
  message: string;
  type?: (typeof notificationTypes)[number];
  category: (typeof notificationCategories)[number];
  priority?: (typeof notificationPriorities)[number];
  actionUrl?: string;
  actionLabel?: string;
  entityType?: (typeof notificationEntityTypes)[number];
  entityId?: string;
};

/**
 * Fires an event-driven notification (new order, low stock crossed, new
 * review submitted...) with no human author — `createdBy`/`updatedBy` stay
 * null. Always broadcast to `all_admins`: a store-wide operational event has
 * no single intended recipient.
 *
 * Callers must never let this throw into the caller's own success path — a
 * notification is a side effect of a real action (an order was placed, a
 * review was submitted), not a precondition for it. Wrap call sites in
 * try/catch and log-only on failure.
 */
export const createSystemNotification = async (input: SystemNotificationInput) => {
  const notice = await NotificationModel.create({
    title: input.title,
    message: input.message,
    type: input.type ?? "info",
    category: input.category,
    priority: input.priority ?? "normal",
    recipientType: "all_admins",
    actionUrl: input.actionUrl ?? "",
    actionLabel: input.actionLabel ?? "",
    entityType: input.entityType ?? null,
    entityId: input.entityId ?? null,
    isRead: false,
    readAt: null,
    createdBy: null,
    updatedBy: null
  });
  // Nobody waits for the phones.
  void pushNews(notice).catch((error: unknown) => {
    logger.error("News did not go out to the phones", { error: error instanceof Error ? error.message : String(error) });
  });
  return notice;
};

export const listNotifications = async (query: ListNotificationsQuery) => {
  const filter = buildListFilter(query);
  const skip = (query.page - 1) * query.limit;

  const [notifications, total, summary] = await Promise.all([
    NotificationModel.find(filter)
      .populate(populateNotificationRelations)
      .sort(buildNotificationSort(query))
      .skip(skip)
      .limit(query.limit),
    NotificationModel.countDocuments(filter),
    getSummary(filter)
  ]);

  return {
    notifications,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    },
    summary
  };
};

export const listMyNotifications = async (auth: AuthContext, query: ListMyNotificationsQuery) => {
  const filter = buildMyFilter(auth, query, false, query.includeExpired);
  const skip = (query.page - 1) * query.limit;

  const [notifications, total, summary] = await Promise.all([
    NotificationModel.find(filter)
      .populate(populateNotificationRelations)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit),
    NotificationModel.countDocuments(filter),
    getSummary(filter)
  ]);

  return {
    notifications,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    },
    summary
  };
};

export const listUnreadNotifications = async (auth: AuthContext, query: ListUnreadNotificationsQuery) => {
  const filter = buildMyFilter(auth, query, true);
  const notifications = await NotificationModel.find(filter)
    .populate(populateNotificationRelations)
    .sort({ createdAt: -1 })
    .limit(query.limit);

  return {
    notifications,
    count: notifications.length
  };
};

export const getNotificationById = async (id: string) => {
  const notification = await NotificationModel.findById(id).populate(populateNotificationRelations);

  if (!notification) {
    throw new ApiError(404, "Notification not found");
  }

  return notification;
};

export const markNotificationRead = async (id: string, updatedBy: string) => {
  const notification = await NotificationModel.findByIdAndUpdate(
    id,
    {
      isRead: true,
      readAt: new Date(),
      updatedBy
    },
    {
      returnDocument: "after",
      runValidators: true
    }
  ).populate(populateNotificationRelations);

  if (!notification) {
    throw new ApiError(404, "Notification not found");
  }

  return notification;
};

export const markNotificationUnread = async (id: string, updatedBy: string) => {
  const notification = await NotificationModel.findByIdAndUpdate(
    id,
    {
      isRead: false,
      readAt: null,
      updatedBy
    },
    {
      returnDocument: "after",
      runValidators: true
    }
  ).populate(populateNotificationRelations);

  if (!notification) {
    throw new ApiError(404, "Notification not found");
  }

  return notification;
};

export const markAllNotificationsRead = async (
  auth: AuthContext,
  query: MarkAllNotificationsReadQuery
) => {
  const filter: QueryFilter<Notification> = {
    $and: [
      relevantNotificationFilter(auth),
      { isRead: false },
      ...(query.includeExpired ? [] : [activeExpiryFilter()])
    ]
  };

  const result = await NotificationModel.updateMany(filter, {
    $set: {
      isRead: true,
      readAt: new Date(),
      updatedBy: auth.userId
    }
  });

  return {
    modifiedCount: result.modifiedCount
  };
};

export const updateNotification = async (id: string, input: UpdateNotificationInput, updatedBy: string) => {
  const notification = await NotificationModel.findByIdAndUpdate(
    id,
    {
      ...input,
      updatedBy
    },
    {
      returnDocument: "after",
      runValidators: true
    }
  ).populate(populateNotificationRelations);

  if (!notification) {
    throw new ApiError(404, "Notification not found");
  }

  return notification;
};

export const deleteNotification = async (id: string) => {
  const notification = await NotificationModel.findByIdAndDelete(id);

  if (!notification) {
    throw new ApiError(404, "Notification not found");
  }
};

export const clearReadNotifications = async (auth: AuthContext, query: ClearReadNotificationsQuery) => {
  if (query.scope === "all" && auth.role !== "super_admin") {
    throw new ApiError(403, "Only super admin can clear all read notifications");
  }

  const filter: QueryFilter<Notification> =
    query.scope === "all"
      ? { isRead: true }
      : {
          $and: [relevantNotificationFilter(auth), { isRead: true }]
        };

  const result = await NotificationModel.deleteMany(filter);

  return {
    deletedCount: result.deletedCount
  };
};
