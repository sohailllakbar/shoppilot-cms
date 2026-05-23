import { z } from "zod";

const productIdSchema = z
  .string({
    required_error: "Product is required",
    invalid_type_error: "Product must be a string"
  })
  .regex(/^[a-f\d]{24}$/i, "Invalid product ID");

const quantitySchema = z
  .number({
    required_error: "Quantity is required",
    invalid_type_error: "Quantity must be a number"
  })
  .int("Quantity must be a whole number")
  .positive("Quantity must be at least 1");

export const addCartItemSchema = z.object({
  body: z.object({
    product: productIdSchema,
    quantity: quantitySchema
  })
});

export const updateCartItemSchema = z.object({
  params: z.object({
    productId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid product ID")
  }),
  body: z.object({
    quantity: z
      .number({
        required_error: "Quantity is required",
        invalid_type_error: "Quantity must be a number"
      })
      .int("Quantity must be a whole number")
      .min(0, "Quantity must be at least 0")
  })
});

export const removeCartItemSchema = z.object({
  params: z.object({
    productId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid product ID")
  })
});

export type AddCartItemInput = z.infer<typeof addCartItemSchema>["body"];
export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>["body"];
