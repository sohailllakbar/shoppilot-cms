import { z } from "zod";
import { dayMessageKinds } from "../utils/day-messages.js";
import { objectIdSchema } from "../validators/common.validation.js";

const params = z.object({ id: objectIdSchema });

export const listDayMessagesSchema = z.object({ query: z.object({ folder: z.enum(["open", "written"]).optional().default("open") }) });
export const dayMessageOrderSchema = z.object({ params });
export const markDayMessageSchema = z.object({
  params,
  body: z.object({
    kind: z.enum(dayMessageKinds),
    /** What runs out. The other messages are about the whole order. */
    products: z.array(objectIdSchema).max(50).optional().default([]),
    written: z.boolean().optional().default(true),
    /** Not this time: it leaves the list, and nobody was written to. */
    isSkipped: z.boolean().optional().default(false)
  })
});

const code = z.object({ code: z.string().trim().min(1).max(80) });
export const openRatingSchema = z.object({ params: code });
export const rateProductSchema = z.object({
  params: code,
  body: z.object({
    product: objectIdSchema,
    rating: z.number({ required_error: "Please choose how many stars you give" }).int().min(1, "Please choose how many stars you give").max(5, "Five stars are the most"),
    comment: z.string().trim().max(2000, "Please use up to 2,000 letters").optional().default(""),
    customerName: z.string().trim().max(80, "This name is too long").optional().default("")
  })
});

export type ListDayMessagesQuery = z.infer<typeof listDayMessagesSchema>["query"];
export type MarkDayMessageInput = z.infer<typeof markDayMessageSchema>["body"];
export type RateProductInput = z.infer<typeof rateProductSchema>["body"];
