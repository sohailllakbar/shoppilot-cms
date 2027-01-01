import { z } from "zod";
import { waysToPay } from "../models/order.model.js";
import { comparablePhone } from "../utils/phone-search.js";
import { emailOrNothing } from "../validators/common.validation.js";
import { addressParts } from "./address.validation.js";
import { cartItemSchema } from "./cart.validation.js";
import { giftCodesSchema } from "./giftCard.validation.js";

/** Where an order by hand came from. "counter": paid and taken along, there is no parcel. */
export const handChannels = ["whatsapp", "phone", "social", "counter"] as const;

const emailSchema = emailOrNothing.optional().default("");

const askedSchema = z.object({
  from: z.enum(handChannels, { required_error: "Please say where the order came from", invalid_type_error: "Please say where the order came from" }),
  items: z.array(cartItemSchema).min(1, "Choose at least one product").max(60, "This is too much for one order"),
  country: addressParts.country,
  region: addressParts.region,
  city: z.string().trim().max(100, "City cannot be more than 100 characters").optional().default(""),
  couponCode: z.string().trim().max(60).transform((code) => code.toUpperCase() || undefined).optional(),
  giftCodes: giftCodesSchema,
  paymentMethod: z.enum(waysToPay, { required_error: "Please choose how it is paid", invalid_type_error: "Please choose how it is paid" }),
  customerPhone: z.string().trim().max(40, "This phone number is too long").optional().default(""),
  customerEmail: emailSchema,
  /** Something off that was agreed with the customer. */
  less: z.number({ invalid_type_error: "Please write a number" }).min(0, "This cannot be less than 0").max(100_000_000).optional().default(0),
  lessReason: z.string().trim().max(80, "Please use at most 80 letters").optional().default("")
});

export const quoteByHandSchema = z.object({
  // While somebody still types, half an email is no mistake yet.
  body: askedSchema.extend({ customerEmail: z.string().trim().toLowerCase().max(200).optional().default("") })
});

export const takeByHandSchema = z.object({
  body: askedSchema
    .extend({
      /** Made once by the page, so a second tap on a slow phone does not make a second order. */
      ticket: z.string({ required_error: "Please open the page again" }).uuid("Please open the page again"),
      customerName: z.string().trim().max(120, "This name is too long").optional().default(""),
      shippingAddress: z.string().trim().max(500, "This address is too long").optional().default(""),
      ...addressParts,
      deliveryNote: z.string().trim().max(300, "Please use at most 300 letters").optional().default(""),
      expectedTotal: z.number().min(0).optional(),
      expectedToPay: z.number().min(0).optional(),
      isPaid: z.boolean().optional().default(false)
    })
    .superRefine((body, context) => {
      if (body.from === "counter") return;
      const missing = (path: string, message: string) => context.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });
      if (!body.customerName) missing("customerName", "Please write the customer's name");
      if (comparablePhone(body.customerPhone).length < 7) missing("customerPhone", "Please write the customer's phone number, for the delivery");
      if (!body.shippingAddress) missing("shippingAddress", "Please write the address");
    })
});

export const findPeopleSchema = z.object({
  query: z.object({ search: z.string().trim().min(2, "Please write at least two letters").max(120) })
});

export type QuoteByHandInput = z.infer<typeof quoteByHandSchema>["body"];
export type TakeByHandInput = z.infer<typeof takeByHandSchema>["body"];
