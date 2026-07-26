import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const contactMessageTypes = [
  "contact",
  "support",
  "complaint",
  "inquiry",
  "bulk_order",
  "return_request",
  "refund_request",
  "order_issue",
  "product_question",
  "other"
] as const;

export const contactMessageCategories = [
  "general",
  "orders",
  "shipping",
  "returns",
  "refunds",
  "payments",
  "products",
  "technical",
  "partnership",
  "other"
] as const;

export const contactMessageStatuses = ["new", "read", "in_progress", "replied", "resolved", "closed", "spam"] as const;

export const contactMessagePriorities = ["low", "normal", "high", "urgent"] as const;

export const contactMessageSources = [
  "website_contact_form",
  "product_page",
  "order_page",
  "checkout_page",
  "footer",
  "admin",
  "other"
] as const;

const contactMessageSchema = new Schema(
  {
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: true,
      index: true
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true
    },
    phone: {
      type: String,
      default: "",
      trim: true
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 200
    },
    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 5000
    },
    type: {
      type: String,
      enum: contactMessageTypes,
      default: "contact",
      required: true,
      index: true
    },
    category: {
      type: String,
      enum: contactMessageCategories,
      default: "general",
      required: true,
      index: true
    },
    status: {
      type: String,
      enum: contactMessageStatuses,
      default: "new",
      required: true,
      index: true
    },
    priority: {
      type: String,
      enum: contactMessagePriorities,
      default: "normal",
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
    resolvedAt: {
      type: Date,
      default: null
    },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true
    },
    adminNotes: {
      type: String,
      default: "",
      trim: true
    },
    responseMessage: {
      type: String,
      default: "",
      trim: true
    },
    respondedAt: {
      type: Date,
      default: null
    },
    respondedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      default: null
    },
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      default: null
    },
    ipAddress: {
      type: String,
      default: "",
      trim: true
    },
    userAgent: {
      type: String,
      default: "",
      trim: true
    },
    source: {
      type: String,
      enum: contactMessageSources,
      default: "website_contact_form",
      required: true
    },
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

contactMessageSchema.index({
  name: "text",
  email: "text",
  phone: "text",
  subject: "text",
  message: "text",
  type: "text",
  category: "text",
  status: "text",
  priority: "text",
  adminNotes: "text",
  responseMessage: "text"
});
contactMessageSchema.index({ createdAt: -1 });
contactMessageSchema.index({ status: 1, priority: 1 });
contactMessageSchema.index({ status: 1, isRead: 1 });

contactMessageSchema.plugin(tenantScopePlugin);

export type ContactMessage = InferSchemaType<typeof contactMessageSchema> & {
  _id: Types.ObjectId;
};

export const ContactMessageModel = model("ContactMessage", contactMessageSchema);
