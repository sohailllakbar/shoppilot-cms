import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const bannerTypes = ["hero", "promotional", "sale", "category", "announcement", "cta"] as const;

export const bannerPositions = [
  "homepage_hero",
  "homepage_top",
  "homepage_middle",
  "homepage_bottom",
  "category_page",
  "product_page",
  "global_top",
  "global_bottom"
] as const;

const bannerSchema = new Schema(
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
      trim: true
    },
    subtitle: {
      type: String,
      default: "",
      trim: true
    },
    description: {
      type: String,
      default: "",
      trim: true
    },
    image: {
      type: String,
      required: true,
      trim: true
    },
    imagePublicId: {
      type: String,
      default: "",
      trim: true
    },
    mobileImage: {
      type: String,
      default: "",
      trim: true
    },
    mobileImagePublicId: {
      type: String,
      default: "",
      trim: true
    },
    buttonText: {
      type: String,
      default: "",
      trim: true
    },
    buttonLink: {
      type: String,
      default: "",
      trim: true
    },
    secondaryButtonText: {
      type: String,
      default: "",
      trim: true
    },
    secondaryButtonLink: {
      type: String,
      default: "",
      trim: true
    },
    type: {
      type: String,
      enum: bannerTypes,
      required: true,
      index: true
    },
    position: {
      type: String,
      enum: bannerPositions,
      required: true,
      index: true
    },
    page: {
      type: String,
      default: "",
      trim: true,
      index: true
    },
    linkedProduct: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      default: null
    },
    linkedCategory: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      default: null
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
      index: true
    },
    sortOrder: {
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
    textColor: {
      type: String,
      default: "#ffffff",
      trim: true
    },
    backgroundColor: {
      type: String,
      default: "#111827",
      trim: true
    },
    overlayColor: {
      type: String,
      default: "#000000",
      trim: true
    },
    overlayOpacity: {
      type: Number,
      default: 0.3,
      min: 0,
      max: 1
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  {
    timestamps: true
  }
);

bannerSchema.index({
  title: "text",
  subtitle: "text",
  description: "text",
  type: "text",
  position: "text"
});
bannerSchema.index({ isActive: 1, type: 1, position: 1, page: 1, sortOrder: 1, createdAt: -1 });

bannerSchema.plugin(tenantScopePlugin);

export type Banner = InferSchemaType<typeof bannerSchema> & {
  _id: Types.ObjectId;
};

export const BannerModel = model("Banner", bannerSchema);
