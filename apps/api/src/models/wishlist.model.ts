import { Schema, model, type InferSchemaType, type Types } from "mongoose";

const wishlistSchema = new Schema(
  {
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

wishlistSchema.index({ user: 1, product: 1 }, { unique: true });

export type WishlistItem = InferSchemaType<typeof wishlistSchema> & {
  _id: Types.ObjectId;
};

export const WishlistModel = model("Wishlist", wishlistSchema);
