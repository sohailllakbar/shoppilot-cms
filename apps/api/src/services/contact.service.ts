import type { QueryFilter, SortOrder } from "mongoose";
import { ContactMessageModel, type ContactMessage } from "../models/contactMessage.model.js";
import { ApiError } from "../utils/api-error.js";
import { logger } from "../utils/logger.js";
import { phonePattern } from "../utils/phone-search.js";
import { createSystemNotification } from "./notification.service.js";
import type {
  AssignContactMessageInput,
  CreateContactMessageInput,
  ListContactMessagesQuery,
  MarkContactMessageReadInput,
  UpdateContactMessageInput,
  UpdateContactMessagePriorityInput,
  UpdateContactMessageStatusInput
} from "../validations/contact.validation.js";

type RequestMetadata = {
  ipAddress?: string;
  userAgent?: string;
  userId?: string;
};

const populateContactRelations = [
  { path: "userId", select: "name email role" },
  { path: "assignedTo", select: "name email role" },
  { path: "respondedBy", select: "name email role" },
  { path: "orderId", select: "customerName customerEmail totalAmount status createdAt" },
  { path: "productId", select: "name slug images price discountPrice" }
];

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildSearchFilter = (search?: string) => {
  if (!search) {
    return {};
  }

  const searchPattern = new RegExp(escapeRegex(search), "i");
  const phone = phonePattern(search);

  return { $or: [...["name", "email", "subject", "message", "adminNotes"].map((field) => ({ [field]: searchPattern })), { phone: phone ?? searchPattern }] };
};

/** What an owner asks: what do I still have to answer? */
const folders: Record<NonNullable<ListContactMessagesQuery["folder"]>, ContactMessage["status"][]> = {
  open: ["new", "read", "in_progress"],
  answered: ["replied", "resolved", "closed"],
  spam: ["spam"]
};

const buildContactMessageFilter = (query: ListContactMessagesQuery): QueryFilter<ContactMessage> => {
  const filter: QueryFilter<ContactMessage> = {
    ...buildSearchFilter(query.search)
  };

  if (query.status) {
    filter.status = query.status;
  } else if (query.folder) {
    filter.status = { $in: folders[query.folder] };
  } else {
    filter.status = { $ne: "spam" };
  }

  if (query.priority) {
    filter.priority = query.priority;
  }

  if (query.type) {
    filter.type = query.type;
  }

  if (query.category) {
    filter.category = query.category;
  }

  if (typeof query.isRead === "boolean") {
    filter.isRead = query.isRead;
  }

  if (query.assignedTo) {
    filter.assignedTo = query.assignedTo;
  }

  if (query.source) {
    filter.source = query.source;
  }

  if (query.dateFrom || query.dateTo) {
    filter.createdAt = {
      ...(query.dateFrom ? { $gte: query.dateFrom } : {}),
      ...(query.dateTo ? { $lte: query.dateTo } : {})
    };
  }

  return filter;
};

const buildContactMessageSort = (query: ListContactMessagesQuery): Record<string, SortOrder> => {
  return {
    [query.sortBy]: query.sortOrder === "asc" ? 1 : -1
  };
};

const getContactMessagesSummary = async () => {
  const [total, newCount, readCount, inProgress, resolved, urgent, unread, open, answered, spam] = await Promise.all([
    ContactMessageModel.countDocuments(),
    ContactMessageModel.countDocuments({ status: "new" }),
    ContactMessageModel.countDocuments({ status: "read" }),
    ContactMessageModel.countDocuments({ status: "in_progress" }),
    ContactMessageModel.countDocuments({ status: "resolved" }),
    ContactMessageModel.countDocuments({ priority: "urgent" }),
    ContactMessageModel.countDocuments({ isRead: false, status: { $ne: "spam" } }),
    ...[folders.open, folders.answered, folders.spam].map((statuses) => ContactMessageModel.countDocuments({ status: { $in: statuses } }))
  ]);

  return {
    total,
    new: newCount,
    read: readCount,
    inProgress,
    resolved,
    urgent,
    unread,
    open,
    answered,
    spam
  };
};

const applyStatusSideEffects = (
  status: UpdateContactMessageStatusInput["status"],
  existingMessage: ContactMessage,
  adminUserId: string
) => {
  const updatePayload: {
    status: UpdateContactMessageStatusInput["status"];
    updatedBy: string;
    isRead?: boolean;
    readAt?: Date;
    resolvedAt?: Date;
    respondedAt?: Date;
  } = {
    status,
    updatedBy: adminUserId
  };

  if (status === "read") {
    updatePayload.isRead = true;
    updatePayload.readAt = existingMessage.readAt ?? new Date();
  }

  if (status === "replied" && (existingMessage.responseMessage || !existingMessage.respondedAt)) {
    updatePayload.respondedAt = existingMessage.respondedAt ?? new Date();
  }

  if (status === "resolved" || status === "closed") {
    updatePayload.resolvedAt = new Date();
    updatePayload.isRead = true;
    updatePayload.readAt = existingMessage.readAt ?? new Date();
  }

  return updatePayload;
};

export const createContactMessage = async (input: CreateContactMessageInput, metadata: RequestMetadata) => {
  const message = await ContactMessageModel.create({
    ...input,
    status: "new",
    isRead: false,
    userId: metadata.userId ?? null,
    createdBy: metadata.userId ?? null,
    updatedBy: metadata.userId ?? null,
    ipAddress: metadata.ipAddress ?? "",
    userAgent: metadata.userAgent ?? ""
  });

  // Side effect of a committed message, not a precondition for one.
  try {
    await createSystemNotification({
      title: "New message",
      message: `${input.name}: "${input.subject}"`,
      category: "contact",
      type: "info",
      actionUrl: `/contact/${message.id}`,
      actionLabel: "View message",
      entityType: "contact_message",
      entityId: message.id
    });
  } catch (error) {
    logger.error("Failed to create new-contact-message notification", { error: error instanceof Error ? error.message : String(error), messageId: message.id });
  }

  return message;
};

export const listContactMessages = async (query: ListContactMessagesQuery) => {
  const filter = buildContactMessageFilter(query);
  const skip = (query.page - 1) * query.limit;

  const [messages, total, summary] = await Promise.all([
    ContactMessageModel.find(filter)
      .populate(populateContactRelations)
      .sort(buildContactMessageSort(query))
      .skip(skip)
      .limit(query.limit),
    ContactMessageModel.countDocuments(filter),
    getContactMessagesSummary()
  ]);

  return {
    messages,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    },
    summary
  };
};

export const getContactMessageById = async (id: string) => {
  const message = await ContactMessageModel.findById(id).populate(populateContactRelations);

  if (!message) {
    throw new ApiError(404, "Contact message not found");
  }

  return message;
};

export const updateContactMessage = async (
  id: string,
  input: UpdateContactMessageInput,
  adminUserId: string
) => {
  const message = await ContactMessageModel.findById(id);

  if (!message) {
    throw new ApiError(404, "Contact message not found");
  }

  const updatePayload: {
    subject?: string;
    category?: UpdateContactMessageInput["category"];
    type?: UpdateContactMessageInput["type"];
    adminNotes?: string;
    responseMessage?: string;
    assignedTo?: string | null;
    respondedAt?: Date;
    respondedBy?: string;
    status?: ContactMessage["status"];
    updatedBy: string;
  } = {
    ...input,
    updatedBy: adminUserId
  };

  if (typeof input.responseMessage === "string" && input.responseMessage.trim()) {
    updatePayload.respondedAt = new Date();
    updatePayload.respondedBy = adminUserId;

    if (!["resolved", "closed", "spam"].includes(message.status)) {
      updatePayload.status = "replied";
    }
  }

  const updatedMessage = await ContactMessageModel.findByIdAndUpdate(id, updatePayload, {
    returnDocument: "after",
    runValidators: true
  }).populate(populateContactRelations);

  if (!updatedMessage) {
    throw new ApiError(404, "Contact message not found");
  }

  return updatedMessage;
};

export const updateContactMessageStatus = async (
  id: string,
  input: UpdateContactMessageStatusInput,
  adminUserId: string
) => {
  const message = await ContactMessageModel.findById(id);

  if (!message) {
    throw new ApiError(404, "Contact message not found");
  }

  const updatedMessage = await ContactMessageModel.findByIdAndUpdate(
    id,
    applyStatusSideEffects(input.status, message, adminUserId),
    {
      returnDocument: "after",
      runValidators: true
    }
  ).populate(populateContactRelations);

  if (!updatedMessage) {
    throw new ApiError(404, "Contact message not found");
  }

  return updatedMessage;
};

export const updateContactMessagePriority = async (
  id: string,
  input: UpdateContactMessagePriorityInput,
  adminUserId: string
) => {
  const message = await ContactMessageModel.findByIdAndUpdate(
    id,
    {
      priority: input.priority,
      updatedBy: adminUserId
    },
    {
      returnDocument: "after",
      runValidators: true
    }
  ).populate(populateContactRelations);

  if (!message) {
    throw new ApiError(404, "Contact message not found");
  }

  return message;
};

export const assignContactMessage = async (id: string, input: AssignContactMessageInput, adminUserId: string) => {
  const message = await ContactMessageModel.findById(id);

  if (!message) {
    throw new ApiError(404, "Contact message not found");
  }

  const updatePayload: {
    assignedTo: string | null;
    updatedBy: string;
    status?: ContactMessage["status"];
  } = {
    assignedTo: input.assignedTo ?? null,
    updatedBy: adminUserId
  };

  if (input.assignedTo && !["resolved", "closed", "spam"].includes(message.status)) {
    updatePayload.status = "in_progress";
  }

  const updatedMessage = await ContactMessageModel.findByIdAndUpdate(id, updatePayload, {
    returnDocument: "after",
    runValidators: true
  }).populate(populateContactRelations);

  if (!updatedMessage) {
    throw new ApiError(404, "Contact message not found");
  }

  return updatedMessage;
};

export const markContactMessageAsRead = async (
  id: string,
  input: MarkContactMessageReadInput,
  adminUserId: string
) => {
  const message = await ContactMessageModel.findById(id);

  if (!message) {
    throw new ApiError(404, "Contact message not found");
  }

  const updatePayload: {
    isRead: boolean;
    updatedBy: string;
    readAt?: Date | null;
    status?: ContactMessage["status"];
  } = {
    isRead: input.isRead,
    updatedBy: adminUserId
  };

  if (input.isRead) {
    updatePayload.readAt = message.readAt ?? new Date();

    if (message.status === "new") {
      updatePayload.status = "read";
    }
  } else {
    updatePayload.readAt = null;
  }

  const updatedMessage = await ContactMessageModel.findByIdAndUpdate(id, updatePayload, {
    returnDocument: "after",
    runValidators: true
  }).populate(populateContactRelations);

  if (!updatedMessage) {
    throw new ApiError(404, "Contact message not found");
  }

  return updatedMessage;
};

export const deleteContactMessage = async (id: string) => {
  const message = await ContactMessageModel.findByIdAndDelete(id);

  if (!message) {
    throw new ApiError(404, "Contact message not found");
  }
};
