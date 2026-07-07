import { z } from "zod";
import { paginationQuerySchema } from "../validators/common.validation.js";
import { productAttributeFieldTypes } from "../models/productAttribute.model.js";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid ID");
const slugSchema = z.string().trim().min(2).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase words separated by hyphens");
const optionalUrl = z.string().trim().url("URL must be valid").or(z.literal("")).optional().default("");

const choiceSchema = z.object({
  id: z.string().trim().min(1).max(80),
  label: z.string().trim().min(1).max(80),
  value: z.string().trim().min(1).max(80),
  colorHex: z.string().trim().regex(/^#(?:[0-9a-fA-F]{3}){1,2}$/, "Color must be a valid hex value").or(z.literal("")).optional().default(""),
  image: optionalUrl,
  order: z.number().int().min(0).optional().default(0),
  enabled: z.boolean().optional().default(true)
});

const validationRulesSchema = z.object({
  min: z.number().nullable().optional().default(null),
  max: z.number().nullable().optional().default(null),
  minLength: z.number().int().min(0).nullable().optional().default(null),
  maxLength: z.number().int().min(0).nullable().optional().default(null),
  pattern: z.string().trim().max(200).optional().default("")
}).optional().default({});

const definitionBaseBody = z.object({
  name: z.string().trim().min(2).max(120),
  slug: slugSchema,
  description: z.string().trim().max(500).optional().default(""),
  type: z.enum(productAttributeFieldTypes),
  group: objectId.nullable().optional().default(null),
  unit: z.string().trim().max(30).optional().default(""),
  unitOptions: z.array(z.string().trim().min(1).max(30)).max(30).optional().default([]),
  choices: z.array(choiceSchema).max(80).optional().default([]),
  required: z.boolean().optional().default(false),
  filterable: z.boolean().optional().default(false),
  searchable: z.boolean().optional().default(false),
  comparable: z.boolean().optional().default(false),
  useForVariants: z.boolean().optional().default(false),
  showOnStorefront: z.boolean().optional().default(true),
  order: z.number().int().min(0).optional().default(0),
  enabled: z.boolean().optional().default(true),
  validation: validationRulesSchema,
  categoryIds: z.array(objectId).max(100).optional().default([])
});

const definitionBody = definitionBaseBody.superRefine((definition, context) => {
  if (definition.useForVariants && !["select", "multiSelect", "color", "text"].includes(definition.type)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["useForVariants"], message: "Only choice-like attributes can be used for product options" });
  }
  if (["select", "multiSelect", "color"].includes(definition.type) && definition.choices.length === 0) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["choices"], message: "This field type requires at least one choice" });
  }
  const values = new Set<string>();
  definition.choices.forEach((choice, index) => {
    const normalized = choice.value.toLowerCase();
    if (values.has(normalized)) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["choices", index, "value"], message: "Choice values must be unique" });
    }
    values.add(normalized);
  });
});

const groupBody = z.object({
  name: z.string().trim().min(2).max(100),
  slug: slugSchema,
  description: z.string().trim().max(400).optional().default(""),
  order: z.number().int().min(0).optional().default(0),
  enabled: z.boolean().optional().default(true)
});

export const listAttributeDefinitionsSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    search: z.string().trim().optional(),
    type: z.enum(productAttributeFieldTypes).optional(),
    enabled: z.preprocess((value) => value === "true" ? true : value === "false" ? false : undefined, z.boolean().optional()),
    useForVariants: z.preprocess((value) => value === "true" ? true : value === "false" ? false : undefined, z.boolean().optional())
  })
});

export const createAttributeDefinitionSchema = z.object({ body: definitionBody });
export const updateAttributeDefinitionSchema = z.object({
  params: z.object({ id: objectId }),
  body: definitionBaseBody.partial().refine((body) => Object.keys(body).length > 0, "At least one field is required")
});
export const attributeIdSchema = z.object({ params: z.object({ id: objectId }) });

export const listAttributeGroupsSchema = z.object({ query: z.object({ ...paginationQuerySchema, search: z.string().trim().optional() }) });
export const createAttributeGroupSchema = z.object({ body: groupBody });
export const updateAttributeGroupSchema = z.object({ params: z.object({ id: objectId }), body: groupBody.partial().refine((body) => Object.keys(body).length > 0, "At least one field is required") });

export type ListAttributeDefinitionsQuery = z.infer<typeof listAttributeDefinitionsSchema>["query"];
export type CreateAttributeDefinitionInput = z.infer<typeof createAttributeDefinitionSchema>["body"];
export type UpdateAttributeDefinitionInput = z.infer<typeof updateAttributeDefinitionSchema>["body"];
export type ListAttributeGroupsQuery = z.infer<typeof listAttributeGroupsSchema>["query"];
export type CreateAttributeGroupInput = z.infer<typeof createAttributeGroupSchema>["body"];
export type UpdateAttributeGroupInput = z.infer<typeof updateAttributeGroupSchema>["body"];
