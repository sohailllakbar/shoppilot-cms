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

export const getWishlist = async (userId: string) => {
  const wishlist = await WishlistModel.find({ user: userId })
    .populate("product", "name slug price discountPrice images stock isActive sizes colors options variants")
    .sort({ createdAt: -1 });

  return {
    wishlist,
    total: wishlist.length
  };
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
