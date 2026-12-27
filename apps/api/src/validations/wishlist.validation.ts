import { z } from "zod";

const productIdSchema = z
  .string({
    required_error: "Product is required",
    invalid_type_error: "Product must be a string"
  })
  .regex(/^[a-f\d]{24}$/i, "Invalid product ID");

export const addWishlistItemSchema = z.object({
  body: z.object({
    product: productIdSchema
  })
});

export const mergeWishlistSchema = z.object({
  body: z.object({
    products: z.array(productIdSchema).min(1, "Choose at least one product").max(100, "A wishlist can hold up to 100 products at once")
  })
});

export const removeWishlistItemSchema = z.object({
  params: z.object({
    productId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid product ID")
  })
});

export type AddWishlistItemInput = z.infer<typeof addWishlistItemSchema>["body"];
