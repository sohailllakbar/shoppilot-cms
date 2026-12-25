import { z } from "zod";

const generateProductCopyBodySchema = z.object({
  productName: z.string().trim().min(1, "Product name is required").max(200),
  category: z.string().trim().max(120).optional(),
  keyFeatures: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
  tone: z.enum(["premium", "playful", "minimal", "bold"]).optional(),
  price: z.number().finite().min(0).optional()
});

export const generateProductCopySchema = z.object({
  body: generateProductCopyBodySchema
});

export type GenerateProductCopyInput = z.infer<typeof generateProductCopySchema>["body"];
