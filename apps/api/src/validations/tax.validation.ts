import { z } from "zod";
import {
  taxAppliesTo,
  taxCustomerTypes,
  taxFeeTypes,
  taxPaymentMethods,
  taxPriceModes,
  taxRuleTypes,
  taxShippingMethods,
  taxValueTypes
} from "../models/taxRule.model.js";
import { booleanQuerySchema, paginationQuerySchema } from "../validators/common.validation.js";
import { addressParts } from "./address.validation.js";

const objectIdRegex = /^[a-f\d]{24}$/i;
const objectIdArray = z.array(z.string().trim().regex(objectIdRegex, "Invalid ID")).optional().default([]);
const optionalObjectId = (message: string) => z.string().trim().regex(objectIdRegex, message).nullable().optional();
const slugSchema = z.string().trim().min(1).transform((value) => value.toLowerCase()).refine((value) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value), "Tax rule slug must be URL friendly");

const validateAmounts = (body: { calculationType?: string; rate?: number; fixedAmount?: number; minOrderAmount?: number; maxOrderAmount?: number | null; startsAt?: Date | null; endsAt?: Date | null }) =>
  (body.calculationType !== "percentage" || typeof body.rate === "number") &&
  (body.calculationType !== "fixed" || typeof body.fixedAmount === "number") &&
  (!body.maxOrderAmount || body.maxOrderAmount >= (body.minOrderAmount ?? 0)) &&
  (!body.startsAt || !body.endsAt || body.endsAt >= body.startsAt);

const taxRuleBodyBaseSchema = z.object({
  name: z.string({ required_error: "Tax rule name is required" }).trim().min(2).max(120),
  slug: slugSchema.optional(),
  description: z.string().trim().max(500).optional().default(""),
  ruleType: z.enum(taxRuleTypes, { required_error: "Rule type is required" }),
  taxType: z.enum(taxValueTypes).optional().default("percentage"),
  feeType: z.enum(taxFeeTypes).optional().default("tax"),
  rate: z.number().min(0, "Rate cannot be negative").max(100, "Rate cannot be greater than 100").optional(),
  fixedAmount: z.number().min(0, "Fixed amount cannot be negative").optional(),
  calculationType: z.enum(taxValueTypes).optional().default("percentage"),
  priceMode: z.enum(taxPriceModes).optional().default("exclusive"),
  country: z.string().trim().optional().default(""),
  province: z.string().trim().optional().default(""),
  city: z.string().trim().optional().default(""),
  postalCodes: z.array(z.string().trim().min(1)).optional().default([]),
  appliesTo: z.enum(taxAppliesTo).optional().default("order"),
  productCategories: objectIdArray,
  productIds: objectIdArray,
  customerTypes: z.array(z.enum(taxCustomerTypes)).optional().default([]),
  paymentMethods: z.array(z.enum(taxPaymentMethods)).optional().default([]),
  shippingMethods: z.array(z.enum(taxShippingMethods)).optional().default([]),
  minOrderAmount: z.number().min(0).optional().default(0),
  maxOrderAmount: z.number().min(0).nullable().optional().default(null),
  isCompound: z.boolean().optional().default(false),
  compoundOn: z.array(z.string().trim().min(1)).optional().default([]),
  priority: z.number().optional().default(0),
  isDefault: z.boolean().optional().default(false),
  startsAt: z.coerce.date().nullable().optional().default(null),
  endsAt: z.coerce.date().nullable().optional().default(null),
  label: z.string().trim().optional().default(""),
  displayOnInvoice: z.boolean().optional().default(true),
  displayOnCheckout: z.boolean().optional().default(true),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.number().min(0).optional().default(0),
  notes: z.string().trim().optional().default("")
});

export const createTaxRuleSchema = z.object({
  body: taxRuleBodyBaseSchema.refine(validateAmounts, { message: "Rate is required for percentage calculation or fixed amount is required for fixed calculation" })
});

export const updateTaxRuleSchema = z.object({
  params: z.object({ id: z.string().regex(objectIdRegex, "Invalid tax rule ID") }),
  body: taxRuleBodyBaseSchema.partial().refine((body) => Object.keys(body).length > 0, { message: "At least one tax rule field is required" }).refine(validateAmounts, { message: "Tax rule calculation values are invalid" })
});

export const listTaxRulesSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    ruleType: z.enum(taxRuleTypes).optional(),
    feeType: z.enum(taxFeeTypes).optional(),
    calculationType: z.enum(taxValueTypes).optional(),
    priceMode: z.enum(taxPriceModes).optional(),
    country: z.string().trim().optional(),
    province: z.string().trim().optional(),
    city: z.string().trim().optional(),
    appliesTo: z.enum(taxAppliesTo).optional(),
    isActive: booleanQuerySchema,
    isDefault: booleanQuerySchema,
    sortBy: z.enum(["createdAt", "updatedAt", "priority", "sortOrder", "name"]).optional().default("priority"),
    sortOrder: z.enum(["asc", "desc"]).optional().default("desc")
  })
});

export const activeTaxRulesSchema = z.object({
  query: z.object({
    country: z.string().trim().optional(),
    province: z.string().trim().optional(),
    city: z.string().trim().optional(),
    ruleType: z.enum(taxRuleTypes).optional(),
    appliesTo: z.enum(taxAppliesTo).optional()
  })
});

export const getTaxRuleByIdSchema = z.object({ params: z.object({ id: z.string().regex(objectIdRegex, "Invalid tax rule ID") }) });
export const updateTaxRuleStatusSchema = z.object({ params: z.object({ id: z.string().regex(objectIdRegex, "Invalid tax rule ID") }), body: z.object({ isActive: z.boolean({ required_error: "Tax rule status is required" }) }) });

const taxItemSchema = z.object({
  productId: z.string().trim().regex(objectIdRegex, "Invalid product ID").optional(),
  categoryId: z.string().trim().regex(objectIdRegex, "Invalid category ID").optional(),
  name: z.string().trim().optional(),
  price: z.number().min(0).optional(),
  quantity: z.number().int().positive().optional(),
  taxable: z.boolean().optional().default(true)
});

export const calculateTaxSchema = z.object({
  body: z.object({
    subtotal: z.number({ required_error: "Subtotal is required" }).min(0),
    shippingFee: z.number().min(0).optional().default(0),
    discountAmount: z.number().min(0).optional().default(0),
    currency: z.string().trim().optional().default("PKR"),
    country: z.string().trim().optional().default(""),
    province: z.string().trim().optional().default(""),
    city: z.string().trim().optional().default(""),
    customerType: z.enum(taxCustomerTypes).optional().default("guest"),
    paymentMethod: z.enum(taxPaymentMethods).optional(),
    shippingMethod: z.enum(taxShippingMethods).optional(),
    items: z.array(taxItemSchema).optional().default([]),
    saveLog: z.boolean().optional().default(false),
    orderId: optionalObjectId("Invalid order ID"),
    cartId: optionalObjectId("Invalid cart ID"),
    userId: optionalObjectId("Invalid user ID"),
    sessionId: z.string().trim().optional().default("")
  })
});

export const previewTaxSchema = z.object({
  body: z.object({
    subtotal: z.number({ required_error: "Subtotal is required" }).min(0),
    country: addressParts.country,
    region: addressParts.region,
    city: z.string().trim().max(100).optional(),
    paymentMethod: z.enum(["cash_on_delivery", "bank_transfer"]).optional()
  })
});

export type PreviewTaxInput = z.infer<typeof previewTaxSchema>["body"];
export type CreateTaxRuleInput = z.infer<typeof createTaxRuleSchema>["body"];
export type UpdateTaxRuleInput = z.infer<typeof updateTaxRuleSchema>["body"];
export type ListTaxRulesQuery = z.infer<typeof listTaxRulesSchema>["query"];
export type ActiveTaxRulesQuery = z.infer<typeof activeTaxRulesSchema>["query"];
export type CalculateTaxInput = z.infer<typeof calculateTaxSchema>["body"];
