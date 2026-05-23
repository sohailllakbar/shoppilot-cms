import { Schema, model, type InferSchemaType, type Types } from "mongoose";

export const subscriberStatuses = ["subscribed", "unsubscribed", "blocked"] as const;

export const subscriberSources = ["website_footer", "popup", "checkout", "account", "admin", "other"] as const;

const newsletterSubscriberSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true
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

export type NewsletterSubscriber = InferSchemaType<typeof newsletterSubscriberSchema> & {
  _id: Types.ObjectId;
};

export const NewsletterSubscriberModel = model("NewsletterSubscriber", newsletterSubscriberSchema);
