import { z } from "zod";
import { saleScopes } from "../models/sale.model.js";
import { objectIdSchema } from "../validators/common.validation.js";

const percent = z
  .number({ required_error: "Percent off is required", invalid_type_error: "Percent off must be a number" })
  .int("Percent off must be a whole number")
  .min(1, "Percent off must be at least 1")
  .max(90, "Percent off cannot be more than 90");
const scope = z.enum(saleScopes);
const target = objectIdSchema.nullable();
const day = z.coerce.date().nullable();

const needsTarget = (body: { scope?: string; target?: string | null }) => !body.scope || body.scope === "all" || Boolean(body.target);
const targetProblem = { path: ["target"], message: "Choose the category or collection of this sale" };
const daysInOrder = (body: { startDate?: Date | null; endDate?: Date | null }) => !body.startDate || !body.endDate || body.startDate <= body.endDate;
const daysProblem = { path: ["endDate"], message: "The last day must be after the first day" };

const saleBodySchema = z.object({
  name: z.string({ required_error: "Name is required" }).trim().min(1, "Name is required").max(80, "Name is too long"),
  percent,
  scope: scope.default("all"),
  target: target.default(null),
  startDate: day.default(null),
  endDate: day.default(null),
  isActive: z.boolean().default(true)
});

const params = z.object({ id: objectIdSchema });

export const createSaleSchema = z.object({ body: saleBodySchema.refine(needsTarget, targetProblem).refine(daysInOrder, daysProblem) });

export const updateSaleSchema = z.object({
  params,
  body: z
    .object({ name: saleBodySchema.shape.name, percent, scope, target, startDate: day, endDate: day, isActive: z.boolean() })
    .partial()
    .refine((body) => Object.keys(body).length > 0, { message: "At least one field is required" })
    .refine(needsTarget, targetProblem)
    .refine(daysInOrder, daysProblem)
});

export const saleIdSchema = z.object({ params });
export const previewSaleSchema = z.object({ body: z.object({ percent, scope: scope.default("all"), target: target.default(null) }).refine(needsTarget, targetProblem) });

export type CreateSaleInput = z.infer<typeof createSaleSchema>["body"];
export type UpdateSaleInput = z.infer<typeof updateSaleSchema>["body"];
export type SalePreviewInput = z.infer<typeof previewSaleSchema>["body"];
