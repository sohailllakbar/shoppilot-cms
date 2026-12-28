import { z } from "zod";
import { offerKinds } from "../models/offer.model.js";
import { objectIdSchema } from "../validators/common.validation.js";

export const maxInSet = 6;

const day = z.coerce.date().nullable();
const fields = {
  name: z.string({ required_error: "Give this set a name" }).trim().min(1, "Give this set a name").max(60, "This name is too long"),
  products: z
    .array(objectIdSchema)
    .transform((ids) => [...new Set(ids.map((id) => id.toLowerCase()))])
    .refine((ids) => ids.length >= 2, "Choose at least 2 products")
    .refine((ids) => ids.length <= maxInSet, `A set can have up to ${maxInSet} products`),
  percent: z.number({ invalid_type_error: "Percent off must be a number" }).int("Percent off must be a whole number").min(1, "Percent off must be at least 1").max(90, "Percent off cannot be more than 90").nullable(),
  price: z.number({ invalid_type_error: "The price must be a number" }).positive("The price must be more than 0").nullable(),
  startDate: day,
  endDate: day,
  isActive: z.boolean()
};

const params = z.object({ id: objectIdSchema });

export const createOfferSchema = z.object({
  body: z.object({
    kind: z.enum(offerKinds).default("set"),
    name: fields.name,
    products: fields.products,
    percent: fields.percent.default(null),
    price: fields.price.default(null),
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
