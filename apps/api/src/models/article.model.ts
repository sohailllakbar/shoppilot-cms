import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const articleStatuses = ["draft", "published"] as const;
export const mostArticleProducts = 12;

const words = { type: String, default: "", trim: true } as const;

/** One article in the journal of a shop. Shoppers see it when it is published and its day has come. */
const articleSchema = new Schema(
  {
    storeId: { type: Schema.Types.ObjectId, ref: "Store", required: true, index: true },
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, trim: true },
    excerpt: words,
    content: { type: String, required: true, trim: true },
    photo: words,
    /** What it is about, such as "Care". Articles with the same one belong together. */
    topic: words,
    author: words,
    /** The products it talks about, in the owner's order. */
    products: { type: [{ type: Schema.Types.ObjectId, ref: "Product" }], default: [] },
    metaTitle: words,
    metaDescription: words,
    ogImage: words,
    status: { type: String, enum: articleStatuses, default: "draft", required: true },
    /** A day that is still to come keeps a published article waiting. */
    publishedAt: { type: Date, default: null },
    /** Counted when it is saved, so a list does not need the whole text. */
    minutes: { type: Number, default: 1, min: 1 },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", required: true }
  },
  { timestamps: true }
);

articleSchema.index({ storeId: 1, slug: 1 }, { unique: true });
articleSchema.index({ storeId: 1, status: 1, publishedAt: -1 });
articleSchema.index({ storeId: 1, products: 1 });

articleSchema.plugin(tenantScopePlugin);

export type Article = InferSchemaType<typeof articleSchema> & { _id: Types.ObjectId };

export const ArticleModel = model("Article", articleSchema);
