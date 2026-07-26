import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const pageStatuses = ["draft", "published", "archived"] as const;

const pageSchema = new Schema(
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
    slug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    excerpt: {
      type: String,
      default: "",
      trim: true
    },
    content: {
      type: String,
      required: true,
      trim: true
    },
    featuredImage: {
      type: String,
      default: "",
      trim: true
    },
    featuredImagePublicId: {
      type: String,
      default: "",
      trim: true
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
    ogImagePublicId: {
      type: String,
      default: "",
      trim: true
    },
    status: {
      type: String,
      enum: pageStatuses,
      default: "draft",
      required: true,
      index: true
    },
    isFeatured: {
      type: Boolean,
      default: false,
      required: true,
      index: true
    },
    sortOrder: {
      type: Number,
      default: 0,
      min: 0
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
    },
    publishedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

pageSchema.index({
  title: "text",
  slug: "text",
  excerpt: "text",
  content: "text"
});
pageSchema.index({ status: 1, isFeatured: 1, sortOrder: 1, createdAt: -1 });
pageSchema.index({ storeId: 1, slug: 1 }, { unique: true });

pageSchema.plugin(tenantScopePlugin);

export type Page = InferSchemaType<typeof pageSchema> & {
  _id: Types.ObjectId;
};

export const PageModel = model("Page", pageSchema);
