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

const selectedOptionSchema = z.object({
  optionId: z.string().trim().min(1).max(80),
  optionLabel: z.string().trim().min(1).max(80),
  valueId: z.string().trim().min(1).max(80),
  // Longer than the name of a size: it may be the words the buyer writes, see utils/personal-text.ts.
  valueLabel: z.string().trim().min(1).max(400)
});

const optionSignatureSchema = z.string().trim().max(1000).optional();

export const cartItemSchema = z.object({
  product: productIdSchema,
  quantity: quantitySchema,
  selectedOptions: z.array(selectedOptionSchema).max(12).optional().default([]),
  selectedVariantId: z.string().trim().max(120).optional().default("")
});

export const addCartItemSchema = z.object({ body: cartItemSchema });

/** A set, or several things chosen together. */
export const addCartItemsSchema = z.object({
  body: z.object({ items: z.array(cartItemSchema).min(1, "Choose at least one product").max(12, "This is too much at once") })
});

export const mergeCartSchema = z.object({
  body: z.object({
    guestToken: z.string({ required_error: "Guest token is required" }).min(1, "Guest token is required").max(2000)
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
      .min(0, "Quantity must be at least 0"),
    optionSignature: optionSignatureSchema
  })
});

export const removeCartItemSchema = z.object({
  params: z.object({
    productId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid product ID")
  }),
  query: z.object({
    optionSignature: optionSignatureSchema
  })
});

export type AddCartItemInput = z.infer<typeof addCartItemSchema>["body"];
export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>["body"];
