import { Schema, model, type InferSchemaType, type Types } from "mongoose";

export const pageStatuses = ["draft", "published", "archived"] as const;

const pageSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true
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

export type Page = InferSchemaType<typeof pageSchema> & {
  _id: Types.ObjectId;
};

export const PageModel = model("Page", pageSchema);
