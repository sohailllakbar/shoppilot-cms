import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

const wishlistSchema = new Schema(
  {
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: true,
      index: true
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true
    }
  },
  {
    timestamps: true
  }
);

wishlistSchema.index({ storeId: 1, user: 1, product: 1 }, { unique: true });

wishlistSchema.plugin(tenantScopePlugin);

export type WishlistItem = InferSchemaType<typeof wishlistSchema> & {
  _id: Types.ObjectId;
};

export const WishlistModel = model("Wishlist", wishlistSchema);
