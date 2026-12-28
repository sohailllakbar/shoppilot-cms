import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const pageSectionTypes = ["hero", "collection_grid", "category_grid", "product_grid", "banner", "content", "reviews", "faqs", "newsletter", "shop_look", "product_tabs", "shop_videos", "promise_line", "need_links", "before_after", "story", "journal"] as const;
export const pageSectionDataSources = ["manual", "featured_products", "latest_products", "sale_products", "category_products", "collections", "categories", "reviews", "faqs"] as const;
export const pageSectionLayouts = ["grid", "carousel", "split", "full_bleed", "compact"] as const;

const pageSectionSchema = new Schema(
  {
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: true,
      index: true
    },
    pageKey: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true
    },
    type: {
      type: String,
      enum: pageSectionTypes,
      required: true,
      index: true
    },
    title: {
      type: String,
      default: "",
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
    dataSource: {
      type: String,
      enum: pageSectionDataSources,
      default: "manual",
      required: true
    },
    linkedCategory: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      default: null
    },
    linkedProducts: {
      type: [Schema.Types.ObjectId],
      ref: "Product",
      default: []
    },
    linkedBanner: {
      type: Schema.Types.ObjectId,
      ref: "Banner",
      default: null
    },
    layout: {
      type: String,
      enum: pageSectionLayouts,
      default: "grid",
      required: true
    },
    sortOrder: {
      type: Number,
      default: 0,
      min: 0
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
      index: true
    },
    settings: {
      type: Schema.Types.Mixed,
      default: {}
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

pageSectionSchema.index({ pageKey: 1, isActive: 1, sortOrder: 1, createdAt: -1 });
pageSectionSchema.index({ title: "text", subtitle: "text", description: "text" });

pageSectionSchema.plugin(tenantScopePlugin);

export type PageSection = InferSchemaType<typeof pageSectionSchema> & {
  _id: Types.ObjectId;
};

export const PageSectionModel = model("PageSection", pageSectionSchema);
