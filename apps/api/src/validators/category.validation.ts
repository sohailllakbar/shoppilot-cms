import { z } from "zod";
import { booleanQuerySchema, paginationQuerySchema } from "./common.validation.js";

// The same rule as isMeasurement in packages/shared, which turns inches into centimetres.
const measurementPattern = /^\d+(\.\d+)?(\s*-\s*\d+(\.\d+)?)?$/;

const sizeChartSchema = z
  .object({
    unit: z.enum(["", "in", "cm"]).optional().default(""),
    note: z.string().trim().max(500, "The note can have at most 500 letters").optional().default(""),
    columns: z.array(z.string().trim().min(1, "Give every column a name").max(40, "A column name can have at most 40 letters")).min(1, "Add at least one measurement").max(8, "A size chart can have at most 8 measurements"),
    rows: z
      .array(
        z.object({
          size: z.string().trim().min(1, "Give every row a size").max(30, "A size can have at most 30 letters"),
          values: z.array(z.string().trim().max(20, "A measurement can have at most 20 letters"))
        })
      )
      .min(1, "Add at least one size")
      .max(40, "A size chart can have at most 40 sizes")
  })
  .superRefine((chart, context) => {
    chart.rows.forEach((row, index) => {
      if (row.values.length !== chart.columns.length) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: ["rows", index, "values"], message: "Every size needs one value for each measurement" });
      }
      const wrong = chart.unit ? row.values.find((value) => value && !measurementPattern.test(value)) : undefined;
      if (wrong) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: ["rows", index, "values"], message: `Size ${row.size}: write "${wrong}" as a number, such as 36, 36.5 or 34-36` });
      }
    });
    const sizes = chart.rows.map((row) => row.size.toLowerCase());
    if (new Set(sizes).size !== sizes.length) context.addIssue({ code: z.ZodIssueCode.custom, path: ["rows"], message: "Each size can be in the chart only once" });
  });

const categoryBodySchema = z.object({
  name: z
    .string({
      required_error: "Category name is required",
      invalid_type_error: "Category name must be a string"
    })
    .trim()
    .min(2, "Category name must be at least 2 characters")
    .max(120, "Category name must be at most 120 characters"),
  slug: z
    .string({
      required_error: "Category slug is required",
      invalid_type_error: "Category slug must be a string"
    })
    .trim()
    .min(2, "Category slug must be at least 2 characters")
    .max(140, "Category slug must be at most 140 characters")
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase words separated by hyphens"),
  description: z.string().trim().max(1000).optional().default(""),
  image: z.string().trim().url().or(z.literal("")).optional().default(""),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.number().int().min(0).optional().default(0),
  sizeChart: sizeChartSchema.nullable().optional()
});

export const createCategorySchema = z.object({
  body: categoryBodySchema
});

export const updateCategorySchema = z.object({
  params: z.object({
    id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid category ID")
  }),
  body: categoryBodySchema.partial().refine((body) => Object.keys(body).length > 0, {
    message: "At least one category field is required"
  })
});

export const getCategoryByIdSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid category ID")
  })
});

export const listCategoriesSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    search: z.string().trim().min(1).max(120).optional(),
    isActive: booleanQuerySchema
  })
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>["body"];
export type ListCategoriesQuery = z.infer<typeof listCategoriesSchema>["query"];
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>["body"];
