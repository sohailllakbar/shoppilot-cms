import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const notificationTypes = ["info", "success", "warning", "error", "system"] as const;

export const notificationCategories = [
  "order",
  "payment",
  "product",
  "stock",
  "review",
  "contact",
  "newsletter",
  "coupon",
  "banner",
  "page",
  "settings",
  "user",
  "system",
  "other"
] as const;

export const notificationPriorities = ["low", "normal", "high", "urgent"] as const;

export const notificationRecipientTypes = ["all_admins", "role_based", "specific_user"] as const;

export const notificationEntityTypes = [
  "order",
  "product",
  "review",
  "contact_message",
  "newsletter_subscriber",
  "coupon",
  "banner",
  "page",
  "user",
  "category",
  "system",
  "other"
] as const;

const notificationSchema = new Schema(
  {
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: true,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 120
    },
    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 1000
    },
    type: {
      type: String,
      enum: notificationTypes,
      default: "info",
      required: true,
      index: true
    },
    category: {
      type: String,
      enum: notificationCategories,
      default: "system",
      required: true,
      index: true
    },
    isRead: {
      type: Boolean,
      default: false,
      required: true,
      index: true
    },
    readAt: {
      type: Date,
      default: null
    },
    priority: {
      type: String,
      enum: notificationPriorities,
      default: "normal",
      required: true,
      index: true
    },
    recipientType: {
      type: String,
      enum: notificationRecipientTypes,
      default: "all_admins",
      required: true,
      index: true
    },
    recipient: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true
    },
    roles: {
      type: [String],
      default: [],
      index: true
    },
    actionUrl: {
      type: String,
      default: "",
      trim: true
    },
    actionLabel: {
      type: String,
      default: "",
      trim: true
    },
    entityType: {
      type: String,
      enum: notificationEntityTypes,
      default: null,
      index: true
    },
    entityId: {
      type: Schema.Types.ObjectId,
      default: null,
      index: true
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {}
    },
    expiresAt: {
      type: Date,
      default: null,
      index: true
    },
    // Optional: a notification an admin composes by hand has a real author,
    // but an event-driven one (new order, low stock, new review...) has no
    // human actor — null means "the system".
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null
    }
  },
  {
    timestamps: true
  }
);

notificationSchema.index({
  title: "text",
  message: "text",
  type: "text",
  category: "text",
  priority: "text",
  actionLabel: "text",
  actionUrl: "text"
});
notificationSchema.index({ createdAt: -1 });
notificationSchema.index({ isRead: 1, createdAt: -1 });
notificationSchema.index({ recipientType: 1, recipient: 1 });
notificationSchema.index({ recipientType: 1, roles: 1 });
notificationSchema.index({ category: 1, priority: 1 });

notificationSchema.plugin(tenantScopePlugin);

export type Notification = InferSchemaType<typeof notificationSchema> & {
  _id: Types.ObjectId;
};

export const NotificationModel = model("Notification", notificationSchema);
