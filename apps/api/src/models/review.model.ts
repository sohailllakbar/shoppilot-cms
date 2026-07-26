import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const reviewStatuses = ["pending", "approved", "rejected"] as const;

const reviewSchema = new Schema(
  {
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: true,
      index: true
    },
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true
    },
    customerName: {
      type: String,
      required: true,
      trim: true
    },
    customerEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },
    title: {
      type: String,
      default: "",
      trim: true
    },
    comment: {
      type: String,
      required: true,
      trim: true
    },
    images: {
      type: [String],
      default: []
    },
    status: {
      type: String,
      enum: reviewStatuses,
      default: "pending",
      required: true,
      index: true
    },
    isFeatured: {
      type: Boolean,
      default: false,
      required: true
    }
  },
  {
    timestamps: true
  }
);

reviewSchema.index({
  customerName: "text",
  customerEmail: "text",
  comment: "text",
  title: "text"
});
reviewSchema.index({ product: 1, status: 1, createdAt: -1 });

reviewSchema.plugin(tenantScopePlugin);

export type Review = InferSchemaType<typeof reviewSchema> & {
  _id: Types.ObjectId;
};

export const ReviewModel = model("Review", reviewSchema);
