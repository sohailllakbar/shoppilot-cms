import { z } from "zod";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Please choose a day").transform((value) => new Date(`${value}T00:00:00.000Z`)).refine((date) => !Number.isNaN(date.getTime()), "Please choose a day that exists");

export const ordersFileSchema = z.object({
  query: z
    .object({
      /** The first and the last day, in the time of the shop. */
      from: day.optional(),
      to: day.optional(),
      /** The last order of the part before this one. */
      after: z.string().regex(/^[a-f\d]{24}$/i, "Invalid order ID").optional()
    })
    .refine(({ from, to }) => !from || !to || from <= to, { message: "The first day has to come before the last one", path: ["to"] })
});

export const customersFileSchema = z.object({ query: z.object({ page: z.coerce.number().int().positive().default(1) }) });

export type OrdersFileQuery = z.infer<typeof ordersFileSchema>["query"];
export type CustomersFileQuery = z.infer<typeof customersFileSchema>["query"];
