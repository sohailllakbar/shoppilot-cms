import { z } from "zod";
import { objectIdSchema } from "../validators/common.validation.js";
import { comparablePhone } from "../utils/phone-search.js";

export const bagContactSchema = z.object({
  body: z.object({
    customerName: z.string().trim().max(120).optional().default(""),
    customerPhone: z.string({ required_error: "Phone is required" }).trim().max(40).refine((phone) => comparablePhone(phone).length >= 7, "This phone number looks too short"),
    customerEmail: z.string().trim().toLowerCase().max(200).email("Email must be valid").or(z.literal("")).optional().default("")
  })
});

export const openBagSchema = z.object({ body: z.object({ code: z.string({ required_error: "The code is missing" }).trim().min(10, "This link is not complete").max(40) }) });

export const listLeftBagsSchema = z.object({ query: z.object({ folder: z.enum(["open", "written"]).optional().default("open") }) });

const params = z.object({ id: objectIdSchema });
export const leftBagIdSchema = z.object({ params });
export const markBagWrittenSchema = z.object({ params, body: z.object({ written: z.boolean().optional().default(true) }) });

export type BagContactInput = z.infer<typeof bagContactSchema>["body"];
export type ListLeftBagsQuery = z.infer<typeof listLeftBagsSchema>["query"];
