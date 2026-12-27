import { ProductModel } from "../models/product.model.js";
import { WishlistModel } from "../models/wishlist.model.js";
import { ApiError } from "../utils/api-error.js";
import type { AddWishlistItemInput } from "../validations/wishlist.validation.js";

const ensureProductExists = async (productId: string) => {
  const product = await ProductModel.exists({ _id: productId });

  if (!product) {
    throw new ApiError(404, "Product not found");
  }
};

export const addProductToWishlist = async (userId: string, input: AddWishlistItemInput) => {
  await ensureProductExists(input.product);

  const existingWishlistItem = await WishlistModel.exists({
    product: input.product,
    user: userId
  });

  if (existingWishlistItem) {
    throw new ApiError(409, "Product is already in wishlist");
  }

  return WishlistModel.create({
    product: input.product,
    user: userId
  });
};

/** Only what a shopper can still open: a product that was deleted or hidden waits quietly. */
export const getWishlist = async (userId: string) => {
  const saved = await WishlistModel.find({ user: userId })
    .populate({
      path: "product",
      match: { isActive: true },
      select: "name slug price discountPrice images stock isActive sizes colors options variants personalText attributes saleLabel category"
    })
    .sort({ createdAt: -1 });
  const wishlist = saved.filter((item) => item.product);

  return {
    wishlist,
    total: wishlist.length
  };
};

/** What somebody saved before signing in. Products that are gone or already saved are passed over. */
export const mergeIntoWishlist = async (userId: string, productIds: string[]) => {
  const wanted = [...new Set(productIds.map((id) => id.toLowerCase()))];
  const [known, saved] = await Promise.all([
    ProductModel.find({ _id: { $in: wanted } }).select("_id").lean(),
    WishlistModel.find({ user: userId, product: { $in: wanted } }).select("product").lean()
  ]);
  const exists = new Set(known.map(({ _id }) => String(_id)));
  const has = new Set(saved.map(({ product }) => String(product)));

  // The newest comes first in the list, so the oldest is saved first.
  for (const product of wanted.filter((id) => exists.has(id) && !has.has(id)).reverse()) {
    await WishlistModel.create({ product, user: userId }).catch((error: { code?: number }) => {
      // Saved by another tab a moment ago.
      if (error.code !== 11000) throw error;
    });
  }

  return getWishlist(userId);
};

export const removeProductFromWishlist = async (userId: string, productId: string) => {
  const wishlistItem = await WishlistModel.findOneAndDelete({
    product: productId,
    user: userId
  });

  if (!wishlistItem) {
    throw new ApiError(404, "Wishlist item not found");
  }
};

export const clearWishlist = async (userId: string) => {
  await WishlistModel.deleteMany({ user: userId });
};
