import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const couponDiscountTypes = ["percentage", "fixed"] as const;

const couponSchema = new Schema(
  {
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: true,
      index: true
    },
    code: {
      type: String,
      required: true,
      uppercase: true,
      trim: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: "",
      trim: true
    },
    discountType: {
      type: String,
      enum: couponDiscountTypes,
      required: true
    },
    discountValue: {
      type: Number,
      required: true,
      min: 0
    },
    minimumOrderAmount: {
      type: Number,
      default: 0,
      min: 0
    },
    maximumDiscountAmount: {
      type: Number,
      default: null,
      min: 0
    },
    usageLimit: {
      type: Number,
      default: null,
      min: 1
    },
    usedCount: {
      type: Number,
      default: 0,
      min: 0
    },
    startDate: {
      type: Date,
      default: null
    },
    endDate: {
      type: Date,
      default: null
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true
    }
  },
  {
    timestamps: true
  }
);

couponSchema.index({ code: "text", title: "text", description: "text" });
couponSchema.index({ isActive: 1, createdAt: -1 });
couponSchema.index({ storeId: 1, code: 1 }, { unique: true });

couponSchema.plugin(tenantScopePlugin);

export type Coupon = InferSchemaType<typeof couponSchema> & {
  _id: Types.ObjectId;
};

export const CouponModel = model("Coupon", couponSchema);
