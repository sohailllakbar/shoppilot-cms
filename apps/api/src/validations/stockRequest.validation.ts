import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid ID");

export const createStockRequestSchema = z.object({
  body: z.object({
    product: objectId,
    variantId: z.string().trim().max(200).optional().default(""),
    choices: z.array(z.string().trim().min(1).max(80)).max(6).optional().default([]),
    name: z.string().trim().max(80, "The name can have at most 80 letters").optional().default(""),
    phone: z
      .string({ required_error: "Please enter your phone number" })
      .trim()
      .max(25, "Please check the phone number")
      .refine((phone) => /^[\d\s+().-]+$/.test(phone) && phone.replace(/\D/g, "").length >= 9, "Please check the phone number")
  })
});

export const listStockRequestsSchema = z.object({ query: z.object({ status: z.enum(["waiting", "told"]).optional().default("waiting") }) });

export const updateStockRequestSchema = z.object({ params: z.object({ id: objectId }), body: z.object({ status: z.enum(["waiting", "told"]) }) });

export const stockRequestIdSchema = z.object({ params: z.object({ id: objectId }) });

export type CreateStockRequestInput = z.infer<typeof createStockRequestSchema>["body"];
export type StockRequestStatus = z.infer<typeof updateStockRequestSchema>["body"]["status"];
