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
    /** Empty when somebody who ordered by phone answers from the link in a message. */
    customerEmail: {
      type: String,
      default: "",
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
    /** Empty when a buyer only gave stars. */
    comment: {
      type: String,
      default: "",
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
    },
    /** Came from the link that only the buyer of an order gets. */
    isBuyer: { type: Boolean, default: false },
    order: { type: Schema.Types.ObjectId, ref: "Order" }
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
// One order speaks once about each product.
reviewSchema.index({ storeId: 1, order: 1, product: 1 }, { unique: true, partialFilterExpression: { order: { $type: "objectId" } } });

reviewSchema.plugin(tenantScopePlugin);

export type Review = InferSchemaType<typeof reviewSchema> & {
  _id: Types.ObjectId;
};

export const ReviewModel = model("Review", reviewSchema);
