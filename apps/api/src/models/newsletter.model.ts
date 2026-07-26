import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const subscriberStatuses = ["subscribed", "unsubscribed", "blocked"] as const;

export const subscriberSources = ["website_footer", "popup", "checkout", "account", "admin", "other"] as const;

const newsletterSubscriberSchema = new Schema(
  {
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: true,
      index: true
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    name: {
      type: String,
      default: "",
      trim: true
    },
    phone: {
      type: String,
      default: "",
      trim: true
    },
    status: {
      type: String,
      enum: subscriberStatuses,
      default: "subscribed",
      required: true,
      index: true
    },
    source: {
      type: String,
      enum: subscriberSources,
      default: "website_footer",
      required: true,
      index: true
    },
    subscribedAt: {
      type: Date,
      default: Date.now
    },
    unsubscribedAt: {
      type: Date,
      default: null
    },
    unsubscribeReason: {
      type: String,
      default: "",
      trim: true
    },
    interests: {
      type: [String],
      default: []
    },
    tags: {
      type: [String],
      default: []
    },
    acceptsMarketing: {
      type: Boolean,
      default: true,
      required: true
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

newsletterSubscriberSchema.index({
  email: "text",
  name: "text",
  phone: "text",
  source: "text",
  status: "text",
  interests: "text",
  tags: "text"
});
newsletterSubscriberSchema.index({ createdAt: -1 });
newsletterSubscriberSchema.index({ status: 1, acceptsMarketing: 1 });
newsletterSubscriberSchema.index({ storeId: 1, email: 1 }, { unique: true });

newsletterSubscriberSchema.plugin(tenantScopePlugin);

export type NewsletterSubscriber = InferSchemaType<typeof newsletterSubscriberSchema> & {
  _id: Types.ObjectId;
};

export const NewsletterSubscriberModel = model("NewsletterSubscriber", newsletterSubscriberSchema);
