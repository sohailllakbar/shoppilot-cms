import { z } from "zod";
import { countryName, isCountry } from "../utils/address.js";
import { worldCountries } from "../utils/world.js";
import { booleanQuerySchema, paginationQuerySchema } from "../validators/common.validation.js";

const objectIdRegex = /^[a-f\d]{24}$/i;

const slugSchema = z
  .string()
  .trim()
  .min(1, "Shipping zone slug cannot be empty")
  .transform((slug) => slug.toLowerCase())
  .refine((slug) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug), "Shipping zone slug must be URL friendly");

const cityArraySchema = z.array(z.string().trim().min(1, "City cannot be empty"));
const countryArraySchema = z.array(z.string().trim().refine(isCountry, "Please choose a country from the list").transform(countryName)).max(worldCountries.length);
const countrySchema = z.string({ invalid_type_error: "Country must be a string" }).trim().max(100, "This is too long").optional();

const validateShippingRules = (body: {
  maxDeliveryDays?: number;
  minDeliveryDays?: number;
  maxOrderAmount?: number | null;
  minOrderAmount?: number;
  supportsExpressDelivery?: boolean;
  expressDeliveryDays?: number;
}) => {
  const minDeliveryDays = body.minDeliveryDays ?? 0;
  const maxDeliveryDays = body.maxDeliveryDays ?? minDeliveryDays;
  const minOrderAmount = body.minOrderAmount ?? 0;

  return (
    maxDeliveryDays >= minDeliveryDays &&
    (!body.maxOrderAmount || body.maxOrderAmount >= minOrderAmount) &&
    (!body.supportsExpressDelivery || typeof body.expressDeliveryDays === "number")
  );
};

const shippingZoneBodyBaseSchema = z.object({
    name: z.string({ required_error: "Shipping zone name is required" }).trim().min(2, "Shipping zone name must be at least 2 characters").max(100),
    slug: slugSchema.optional(),
    description: z.string().trim().max(500, "Description cannot be more than 500 characters").optional().default(""),
    country: z.string().trim().min(1, "Country is required").optional().default("Pakistan"),
    province: z.string().trim().optional().default(""),
    /** One of these two has something in it. */
    cities: cityArraySchema.optional().default([]),
    countries: countryArraySchema.optional().default([]),
    postalCodes: z.array(z.string().trim().min(1, "Postal code cannot be empty")).optional().default([]),
    baseShippingFee: z.number({ required_error: "Base shipping fee is required" }).min(0, "Base shipping fee cannot be negative"),
    freeShippingThreshold: z.number().min(0, "Free shipping threshold cannot be negative").optional().default(0),
    expressShippingFee: z.number().min(0, "Express shipping fee cannot be negative").optional().default(0),
    estimatedDeliveryDays: z.string().trim().optional().default(""),
    minDeliveryDays: z.number().min(0, "Minimum delivery days cannot be negative").optional().default(0),
    maxDeliveryDays: z.number().min(0, "Maximum delivery days cannot be negative").optional().default(0),
    /** Without an answer: yes at home, no in another country. */
    supportsCOD: z.boolean().optional(),
    supportsOnlinePayment: z.boolean().optional().default(true),
    supportsExpressDelivery: z.boolean().optional().default(false),
    expressDeliveryDays: z.number().min(0, "Express delivery days cannot be negative").optional().default(0),
    minOrderAmount: z.number().min(0, "Minimum order amount cannot be negative").optional().default(0),
    maxOrderAmount: z.number().min(0, "Maximum order amount cannot be negative").nullable().optional().default(null),
    isActive: z.boolean().optional().default(true),
    sortOrder: z.number().min(0, "Sort order cannot be negative").optional().default(0),
    courierPartner: z.string().trim().optional().default(""),
    notes: z.string().trim().optional().default("")
  });

const shippingZoneBodySchema = shippingZoneBodyBaseSchema
  .refine(({ cities, countries }) => cities.length || countries.length, { path: ["cities"], message: "At least one city is required" })
  .refine(({ cities, countries }) => !cities.length || !countries.length, { path: ["countries"], message: "Cities are at home. Please make another area for other countries." })
  .refine(validateShippingRules, {
    message: "Shipping zone delivery and order rules are invalid"
  });

export const createShippingZoneSchema = z.object({ body: shippingZoneBodySchema });

export const updateShippingZoneSchema = z.object({
  params: z.object({ id: z.string().regex(objectIdRegex, "Invalid shipping zone ID") }),
  body: shippingZoneBodyBaseSchema
    .partial()
    .refine((body) => Object.keys(body).length > 0, {
      message: "At least one shipping zone field is required"
    })
    .refine(validateShippingRules, {
      message: "Shipping zone delivery and order rules are invalid"
    })
});

export const listShippingZonesSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    search: z.string().trim().max(120).optional(),
    country: z.string().trim().optional(),
    province: z.string().trim().optional(),
    city: z.string().trim().optional(),
    isActive: booleanQuerySchema,
    supportsCOD: booleanQuerySchema,
    supportsExpressDelivery: booleanQuerySchema,
    sortBy: z.enum(["createdAt", "updatedAt", "name", "sortOrder", "baseShippingFee"]).optional().default("sortOrder"),
    sortOrder: z.enum(["asc", "desc"]).optional().default("asc")
  })
});

export const activeShippingZonesSchema = z.object({
  query: z.object({
    city: z.string().trim().optional(),
    country: z.string().trim().optional(),
    province: z.string().trim().optional()
  })
});

export const getShippingZoneByIdSchema = z.object({
  params: z.object({ id: z.string().regex(objectIdRegex, "Invalid shipping zone ID") })
});

export const updateShippingZoneStatusSchema = z.object({
  params: z.object({ id: z.string().regex(objectIdRegex, "Invalid shipping zone ID") }),
  body: z.object({
    isActive: z.boolean({ required_error: "Shipping zone status is required" })
  })
});

export const checkAvailabilitySchema = z.object({
  body: z.object({
    city: z.string({ required_error: "City is required" }).trim().min(1, "City is required"),
    postalCode: z.string().trim().optional(),
    country: countrySchema
  })
});

export const calculateShippingSchema = z.object({
  body: z.object({
    city: z.string({ required_error: "City is required" }).trim().min(1, "City is required"),
    postalCode: z.string().trim().optional(),
    country: countrySchema,
    subtotal: z.number({ required_error: "Subtotal is required" }).min(0, "Subtotal cannot be negative"),
    paymentMethod: z.enum(["cod", "online"], { required_error: "Payment method is required" }),
    deliveryType: z.enum(["standard", "express"]).optional().default("standard")
  })
});

export const quoteShippingSchema = z.object({
  body: z
    .object({
      city: z.string().trim().max(100).optional().default(""),
      country: countrySchema,
      subtotal: z.number({ required_error: "Subtotal is required" }).min(0, "Subtotal cannot be negative")
    })
    .refine(({ city, country }) => city || country, { path: ["city"], message: "City is required" })
});

export const getShippingZoneByCitySchema = z.object({
  params: z.object({
    city: z.string().trim().min(1, "City is required")
  })
});

export type CreateShippingZoneInput = z.infer<typeof createShippingZoneSchema>["body"];
export type UpdateShippingZoneInput = z.infer<typeof updateShippingZoneSchema>["body"];
export type ListShippingZonesQuery = z.infer<typeof listShippingZonesSchema>["query"];
export type ActiveShippingZonesQuery = z.infer<typeof activeShippingZonesSchema>["query"];
export type CheckAvailabilityInput = z.infer<typeof checkAvailabilitySchema>["body"];
export type QuoteShippingInput = z.infer<typeof quoteShippingSchema>["body"];
export type CalculateShippingInput = z.infer<typeof calculateShippingSchema>["body"];
