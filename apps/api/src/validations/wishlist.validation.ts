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

export const removeWishlistItemSchema = z.object({
  params: z.object({
    productId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid product ID")
  })
});

export type AddWishlistItemInput = z.infer<typeof addWishlistItemSchema>["body"];
