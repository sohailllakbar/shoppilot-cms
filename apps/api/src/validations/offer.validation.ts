import { z } from "zod";
import { offerKinds, offerScopes } from "../models/offer.model.js";
import { objectIdSchema } from "../validators/common.validation.js";

const day = z.coerce.date().nullable();
const whole = (name: string, most: number) => z.number({ invalid_type_error: `${name} must be a number` }).int(`${name} must be a whole number`).min(1, `${name} must be at least 1`).max(most, `${name} cannot be more than ${most}`).nullable();
const money = (name: string) => z.number({ invalid_type_error: `${name} must be a number` }).positive(`${name} must be more than 0`).nullable();

// What belongs together is checked in the service, because a change may bring only a part of it.
const fields = {
  name: z.string({ required_error: "Give this offer a name" }).trim().min(1, "Give this offer a name").max(60, "This name is too long"),
  products: z
    .array(objectIdSchema)
    .max(100, "Please choose up to 100 products")
    .transform((ids) => [...new Set(ids.map((id) => id.toLowerCase()))]),
  percent: whole("Percent off", 100),
  price: money("The price"),
  amount: money("The amount"),
  buy: whole("The number to buy", 20),
  free: whole("The number of free ones", 10),
  scope: z.enum(offerScopes),
  category: objectIdSchema.nullable(),
  startDate: day,
  endDate: day,
  isActive: z.boolean()
};

const params = z.object({ id: objectIdSchema });

export const createOfferSchema = z.object({
  body: z.object({
    kind: z.enum(offerKinds).default("set"),
    name: fields.name,
    products: fields.products.default([]),
    percent: fields.percent.default(null),
    price: fields.price.default(null),
    amount: fields.amount.default(null),
    buy: fields.buy.default(null),
    free: fields.free.default(null),
    scope: fields.scope.default("all"),
    category: fields.category.default(null),
    startDate: day.default(null),
    endDate: day.default(null),
    isActive: fields.isActive.default(true)
  })
});

export const updateOfferSchema = z.object({
  params,
  body: z.object(fields).partial().refine((body) => Object.keys(body).length > 0, { message: "At least one field is required" })
});

export const offerIdSchema = z.object({ params });

export type CreateOfferInput = z.infer<typeof createOfferSchema>["body"];
export type UpdateOfferInput = z.infer<typeof updateOfferSchema>["body"];
