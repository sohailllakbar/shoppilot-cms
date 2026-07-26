import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const collectionSourceTypes = ["manual", "category", "tag", "sale", "latest", "featured"] as const;
export const collectionLayouts = ["grid", "editorial", "compact"] as const;
export const collectionBannerPositions = ["top", "inline", "hidden"] as const;

const collectionSchema = new Schema(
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
      trim: true
    },
    slug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    description: {
      type: String,
      default: "",
      trim: true
    },
    image: {
      type: String,
      default: "",
      trim: true
    },
    mobileImage: {
      type: String,
      default: "",
      trim: true
    },
    sourceType: {
      type: String,
      enum: collectionSourceTypes,
      default: "manual",
      required: true,
      index: true
    },
    linkedCategory: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      default: null,
      index: true
    },
    linkedProducts: {
      type: [Schema.Types.ObjectId],
      ref: "Product",
      default: []
    },
    productTags: {
      type: [String],
      default: []
    },
    filterCategories: {
      type: [Schema.Types.ObjectId],
      ref: "Category",
      default: []
    },
    filterSizes: {
      type: [String],
      default: []
    },
    filterColors: {
      type: [String],
      default: []
    },
    minPrice: {
      type: Number,
      default: null,
      min: 0
    },
    maxPrice: {
      type: Number,
      default: null,
      min: 0
    },
    inStockOnly: {
      type: Boolean,
      default: false,
      required: true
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
    metaTitle: {
      type: String,
      default: "",
      trim: true
    },
    metaDescription: {
      type: String,
      default: "",
      trim: true
    },
    metaKeywords: {
      type: [String],
      default: []
    },
    ogImage: {
      type: String,
      default: "",
      trim: true
    },
    layout: {
      type: String,
      enum: collectionLayouts,
      default: "grid",
      required: true
    },
    productsPerRow: {
      type: Number,
      default: 4,
      min: 2,
      max: 5
    },
    showFilters: {
      type: Boolean,
      default: true,
      required: true
    },
    showSorting: {
      type: Boolean,
      default: true,
      required: true
    },
    bannerPosition: {
      type: String,
      enum: collectionBannerPositions,
      default: "top",
      required: true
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

collectionSchema.index({ name: "text", slug: "text", description: "text", productTags: "text" });
collectionSchema.index({ isActive: 1, sortOrder: 1 });
collectionSchema.index({ storeId: 1, slug: 1 }, { unique: true });

collectionSchema.plugin(tenantScopePlugin);

export type Collection = InferSchemaType<typeof collectionSchema> & {
  _id: Types.ObjectId;
};

export const CollectionModel = model("Collection", collectionSchema);
