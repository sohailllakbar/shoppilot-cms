import { z } from "zod";

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const paginationQuerySchema = {
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().trim().optional()
};

/** For records that also exist without an email: an order by phone, a sale at the counter. */
export const emailOrNothing = z.string().trim().toLowerCase().max(200).email("Please check the email address").or(z.literal(""));

export const booleanQuerySchema = z
  .enum(["true", "false"])
  .transform((value) => value === "true")
  .optional();
