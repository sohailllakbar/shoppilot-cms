import { z } from "zod";
import { objectIdSchema, paginationQuerySchema } from "../validators/common.validation.js";

const monthSchema = z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/, "A month is written like 2026-12");
const amount = (name: string) => z.number({ invalid_type_error: `${name} must be a number` }).min(0, `${name} cannot be negative`).max(1_000_000_000, `${name} is too high`);

export const monthEarningsSchema = z.object({ query: z.object({ /** Empty is this month. */ month: monthSchema.optional() }) });

export const listCostsSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    search: z.string().trim().max(120).default(""),
    show: z.enum(["all", "missing"]).default("all"),
    /** Only this one, for its own page. */
    product: objectIdSchema.optional()
  })
});

/** Costs of the day an order came in stay as they are, unless the old number was simply wrong. */
const forOldOrders = z.boolean().default(false);

export const saveCostsSchema = z.object({
  body: z.object({
    costs: z.array(z.object({ product: objectIdSchema, variantId: z.string().trim().max(160).default(""), /** null: nobody knows. */ cost: amount("The cost").nullable() })).min(1, "At least one cost is required").max(300, "At most 300 costs at once"),
    forOldOrders
  })
});

export const saveParcelCostsSchema = z.object({ body: z.object({ parcel: amount("The cost of a delivery").nullable(), back: amount("The cost of the way back").nullable(), forOldOrders }) });

export const orderEarningsSchema = z.object({ params: z.object({ id: objectIdSchema }) });
export const saveOrderParcelSchema = orderEarningsSchema.extend({ body: z.object({ parcel: amount("The cost of the delivery").nullable() }) });

const expenseBody = z.object({ label: z.string().trim().min(1, "Please write what it is for").max(80, "The name can have 80 characters"), amount: amount("The amount").positive("Please write the amount") });
export const createExpenseSchema = z.object({ body: expenseBody.extend({ month: monthSchema, isMonthly: z.boolean().default(false) }) });
/** `month` is the month that the owner looks at: the ones before it stay as they were. */
export const updateExpenseSchema = z.object({ params: z.object({ id: objectIdSchema }), body: expenseBody.extend({ month: monthSchema }) });
export const deleteExpenseSchema = z.object({ params: z.object({ id: objectIdSchema }), query: z.object({ /** Empty takes it away from every month. */ month: monthSchema.optional() }) });

export type ListCostsQuery = z.infer<typeof listCostsSchema>["query"];
export type SaveCostsInput = z.infer<typeof saveCostsSchema>["body"];
export type SaveParcelCostsInput = z.infer<typeof saveParcelCostsSchema>["body"];
export type CreateExpenseInput = z.infer<typeof createExpenseSchema>["body"];
export type UpdateExpenseInput = z.infer<typeof updateExpenseSchema>["body"];
