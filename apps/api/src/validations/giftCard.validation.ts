import { z } from "zod";
import { objectIdSchema, paginationQuerySchema } from "../validators/common.validation.js";

const money = z.number({ required_error: "Please write the amount", invalid_type_error: "The amount must be a number" }).max(100_000_000, "The amount is too high");
const text = (most: number) => z.string().trim().max(most, `At most ${most} letters, please`);
const code = z.string({ required_error: "Please type the code" }).trim().min(1, "Please type the code").max(40, "This is not the code of a gift card");

/** For the shopper's checkout: more cards than this are a mistake. */
export const giftCodesSchema = z.array(code).max(5, "At most 5 gift cards for one order").optional();

export const lookAtGiftCardSchema = z.object({ body: z.object({ code }) });

const about = z.object({
  name: text(120),
  phone: text(40),
  email: z.union([z.literal(""), z.string().trim().toLowerCase().email("Please check the email address")]),
  message: text(300),
  /** The last day it can be used. */
  validUntil: z.coerce.date().nullable()
});

export const createGiftCardSchema = z.object({
  body: about.partial().extend({
    amount: money.positive("Please write the amount"),
    /** Somebody has paid for it, or the shop gives it away. */
    kind: z.enum(["sold", "present"]),
    paidBy: z.enum(["cash", "bank_transfer", "card"]).optional(),
    sendEmail: z.boolean().default(false)
  }).refine(({ sendEmail, email }) => !sendEmail || email, { path: ["email"], message: "Please write an email address first" })
});

export const listGiftCardsSchema = z.object({
  query: z.object({ ...paginationQuerySchema, search: z.string().trim().max(120).default(""), show: z.enum(["open", "over", "all"]).default("open") })
});

export const giftCardByIdSchema = z.object({ params: z.object({ id: objectIdSchema }) });
export const updateGiftCardSchema = giftCardByIdSchema.extend({ body: about.partial().extend({ isStopped: z.boolean().optional() }) });
export const changeGiftCardSchema = giftCardByIdSchema.extend({
  body: z.object({ /** Below zero takes something away. */ amount: money.min(-100_000_000).refine((amount) => amount !== 0, "Please write the amount"), note: text(200).default("") })
});

export type CreateGiftCardInput = z.infer<typeof createGiftCardSchema>["body"];
export type ListGiftCardsQuery = z.infer<typeof listGiftCardsSchema>["query"];
export type UpdateGiftCardInput = z.infer<typeof updateGiftCardSchema>["body"];
export type ChangeGiftCardInput = z.infer<typeof changeGiftCardSchema>["body"];
