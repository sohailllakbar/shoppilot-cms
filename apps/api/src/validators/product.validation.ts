import { z } from "zod";
import { booleanQuerySchema, objectIdSchema, paginationQuerySchema } from "./common.validation.js";

const optionalStringArraySchema = z.array(z.string().trim().min(1).max(80)).optional().default([]);
const attributeFieldTypeSchema = z.enum(["text", "textarea", "number", "boolean", "select", "multiSelect", "color", "measurement", "url"]);
const slugKeySchema = z.string().trim().min(1).max(80).regex(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/, "Use lowercase letters, numbers, dashes, or underscores");

const measurementSchema = z.object({
  value: z.number().finite("Measurement value must be a number"),
  unit: z.string().trim().min(1).max(30)
});

const productAttributeSchema = z.object({
  id: slugKeySchema,
  definition: objectIdSchema.nullable().optional().default(null),
  key: slugKeySchema,
  label: z.string().trim().min(1).max(120),
  type: attributeFieldTypeSchema,
  group: objectIdSchema.nullable().optional().default(null),
  groupLabel: z.string().trim().max(80).optional().default(""),
  value: z.union([z.string().trim().max(4000, "Please write less than 4000 letters for each answer"), z.number(), z.boolean(), z.array(z.string().trim().min(1).max(120)), z.null()]).optional().default(null),
  measurement: measurementSchema.nullable().optional().default(null),
  unit: z.string().trim().max(30).optional().default(""),
  showOnStorefront: z.boolean().optional().default(true),
  useForVariants: z.boolean().optional().default(false),
  order: z.number().int().min(0).optional().default(0),
  source: z.enum(["definition", "custom"]).optional().default("custom")
}).superRefine((attribute, context) => {
  if (attribute.type === "measurement" && !attribute.measurement) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["measurement"], message: "Measurement attributes require a value and unit" });
  }
  if (attribute.type === "url" && typeof attribute.value === "string" && attribute.value && !/^https?:\/\//i.test(attribute.value) && !attribute.value.startsWith("/")) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["value"], message: "URL attributes must be an internal path or a valid URL" });
  }
});

const productOptionChoiceSchema = z.object({
  id: slugKeySchema,
  label: z.string().trim().min(1).max(80),
  value: z.string().trim().min(1).max(80),
  colorHex: z.string().trim().regex(/^#(?:[0-9a-fA-F]{3}){1,2}$/, "Color must be a valid hex value").or(z.literal("")).optional().default(""),
  image: z.string().trim().url("Choice image must be a valid URL").or(z.literal("")).optional().default(""),
  order: z.number().int().min(0).optional().default(0),
  enabled: z.boolean().optional().default(true)
});

const productOptionSchema = z.object({
  id: slugKeySchema,
  definition: objectIdSchema.nullable().optional().default(null),
  name: z.string().trim().min(1).max(80),
  key: slugKeySchema,
  type: z.enum(["select", "button", "color"]).optional().default("button"),
  required: z.boolean().optional().default(true),
  showOnStorefront: z.boolean().optional().default(true),
  supportLabel: z.string().trim().max(80).optional().default(""),
  supportUrl: z.string().trim().refine((value) => value === "" || value.startsWith("/") || /^https?:\/\//i.test(value), "Support URL must be an internal path or URL").optional().default(""),
  order: z.number().int().min(0).optional().default(0),
  choices: z.array(productOptionChoiceSchema).max(60).optional().default([]),
  source: z.enum(["definition", "legacy", "custom"]).optional().default("custom")
}).superRefine((option, context) => {
  const choiceValues = new Set<string>();
  option.choices.forEach((choice, index) => {
    const normalized = choice.value.toLowerCase();
    if (choiceValues.has(normalized)) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["choices", index, "value"], message: "Choice values must be unique" });
    }
    choiceValues.add(normalized);
  });
});

const productVariantOptionValueSchema = z.object({
  optionId: slugKeySchema,
  optionLabel: z.string().trim().min(1).max(80),
  valueId: slugKeySchema,
  valueLabel: z.string().trim().min(1).max(80)
});

const productVariantSchema = z.object({
  id: slugKeySchema,
  title: z.string().trim().min(1).max(180),
  optionSignature: z.string().trim().min(1).max(1000),
  optionValues: z.array(productVariantOptionValueSchema).min(1).max(12),
  sku: z.string().trim().max(120).optional().default(""),
  price: z.number().min(0).nullable().optional().default(null),
  discountPrice: z.number().min(0).nullable().optional().default(null),
  stock: z.number().int().min(0).optional().default(0),
  image: z.string().trim().url("Variant image must be a valid URL").or(z.literal("")).optional().default(""),
  enabled: z.boolean().optional().default(true)
}).superRefine((variant, context) => {
  if (variant.price !== null && variant.discountPrice !== null && variant.discountPrice > variant.price) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["discountPrice"],
      message: "Variant discount price cannot be greater than variant price"
    });
  }
});

const photoSchema = z.string().trim().url("One photo does not work. Please remove it and add it again.").max(2000);

const photoStorySchema = z.object({
  image: photoSchema.or(z.literal("")).optional().default(""),
  title: z.string().trim().max(120, "Please keep the title under 120 letters").optional().default(""),
  text: z.string().trim().max(1000, "Please keep the text under 1000 letters").optional().default("")
});

const beforeAfterSchema = z.object({
  before: photoSchema,
  after: photoSchema,
  note: z.string().trim().max(200, "Please keep the note under 200 letters").optional().default("")
});

const personalTextSchema = z.object({
  label: z.string().trim().min(1, "Please say what the buyer writes, for example: Engraving").max(40, "Please keep this name under 40 letters"),
  hint: z.string().trim().max(160, "Please keep the hint under 160 letters").optional().default(""),
  maxLength: z.number().int("Please use a whole number of letters").min(1, "Please allow at least 1 letter").max(200, "Please allow 200 letters at most").optional().default(20),
  isRequired: z.boolean().optional().default(false)
});

const validateProductVariants = (body: { variants?: Array<{ optionSignature: string; sku?: string }> }, context: z.RefinementCtx) => {
  const signatures = new Set<string>();
  const variantSkus = new Set<string>();

  (body.variants ?? []).forEach((variant, index) => {
    if (signatures.has(variant.optionSignature)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["variants", index, "optionSignature"],
        message: "Variant option combinations must be unique"
      });
    }
    signatures.add(variant.optionSignature);

    if (variant.sku) {
      const normalizedSku = variant.sku.toLowerCase();
      if (variantSkus.has(normalizedSku)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["variants", index, "sku"],
          message: "Variant SKUs must be unique within this product"
        });
      }
      variantSkus.add(normalizedSku);
    }
  });
};

const productBodyBaseSchema = z.object({
  name: z
    .string({
      required_error: "Product name is required",
      invalid_type_error: "Product name must be a string"
    })
    .trim()
    .min(2, "Product name must be at least 2 characters")
    .max(160, "Product name must be at most 160 characters"),
  slug: z
    .string({
      required_error: "Product slug is required",
      invalid_type_error: "Product slug must be a string"
    })
    .trim()
    .min(2, "Product slug must be at least 2 characters")
    .max(180, "Product slug must be at most 180 characters")
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase words separated by hyphens"),
  description: z.string().trim().max(5000).optional().default(""),
  shortDescription: z.string().trim().max(500).optional().default(""),
  category: z
    .string({
      required_error: "Category is required",
      invalid_type_error: "Category must be a valid ID"
    })
    .regex(/^[a-f\d]{24}$/i, "Invalid category ID"),
  price: z
    .number({
      required_error: "Price is required",
      invalid_type_error: "Price must be a number"
    })
    .min(0, "Price cannot be negative"),
  discountPrice: z.number().min(0).nullable().optional().default(null),
  images: z.array(z.string().trim().url()).optional().default([]),
  sizes: optionalStringArraySchema,
  colors: optionalStringArraySchema,
  attributes: z.array(productAttributeSchema).max(80).optional().default([]),
  options: z.array(productOptionSchema).max(12).optional().default([]),
  variants: z.array(productVariantSchema).max(300).optional().default([]),
  goesWith: z.array(objectIdSchema).max(8, "Please choose up to 8 products").optional().default([]),
  photoStory: z.array(photoStorySchema).max(4, "Please use up to 4 photos with text").optional().default([]),
  beforeAfter: beforeAfterSchema.nullable().optional().default(null),
  personalText: personalTextSchema.nullable().optional().default(null),
  lastsDays: z.number().int("Please use whole days").min(1, "It must last at least one day").max(365, "Please use up to 365 days").nullable().optional().default(null),
  stock: z.number().int().min(0).optional().default(0),
  sku: z
    .string({
      required_error: "SKU is required",
      invalid_type_error: "SKU must be a string"
    })
    .trim()
    .min(2, "SKU must be at least 2 characters")
    .max(120, "SKU must be at most 120 characters"),
  tags: optionalStringArraySchema,
  isFeatured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  saleLabel: z.string().trim().max(80).optional().default(""),
  metaTitle: z.string().trim().max(160).optional().default(""),
  metaDescription: z.string().trim().max(300).optional().default("")
});

const productBodySchema = productBodyBaseSchema.superRefine(validateProductVariants);

const createProductBodySchema = productBodySchema.refine(
  (body) => body.discountPrice === null || body.discountPrice <= body.price,
  {
    message: "Discount price cannot be greater than price",
    path: ["discountPrice"]
  }
);

const updateProductBodySchema = productBodyBaseSchema
  .partial()
  .superRefine(validateProductVariants)
  .refine((body) => Object.keys(body).length > 0, {
    message: "At least one product field is required"
  })
  .refine((body) => body.price === undefined || typeof body.discountPrice !== "number" || body.discountPrice <= body.price, {
    message: "The sale price must be lower than the normal price",
    path: ["discountPrice"]
  });

const severalIdsSchema = z.array(objectIdSchema).min(1, "Please choose at least one product").max(200, "Please choose up to 200 products at once");

/** One change for many products. */
export const changeSeveralProductsSchema = z.object({
  body: z.object({
    ids: severalIdsSchema,
    change: z
      .object({
        isActive: z.boolean().optional(),
        isFeatured: z.boolean().optional(),
        category: objectIdSchema.optional(),
        pricePercent: z
          .number({ invalid_type_error: "Please write a number" })
          .int("Please write a whole number of percent")
          .min(-90, "Prices can go down by 90% at most")
          .max(300, "Prices can go up by 300% at most")
          .refine((percent) => percent !== 0, "Please write how many percent")
          .optional()
      })
      .strict()
      .refine((change) => Object.keys(change).length === 1, "Please change one thing at a time")
  })
});

export const deleteSeveralProductsSchema = z.object({ body: z.object({ ids: severalIdsSchema }) });

export const createProductSchema = z.object({
  body: createProductBodySchema
});

export const updateProductSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid product ID")
  }),
  body: updateProductBodySchema
});

export const getProductByIdSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid product ID")
  })
});

export const getProductBySlugSchema = z.object({
  params: z.object({
    slug: z.string().trim().min(1).max(300)
  })
});

export const productFiltersSchema = z.object({
  query: z.object({
    category: objectIdSchema.optional(),
    collection: z.string().trim().min(1).max(300).optional()
  })
});

export const listProductsSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    /** Several products by id, with commas between them: the wishlist of somebody without an account. */
    ids: z.string().regex(/^[a-f\d]{24}(,[a-f\d]{24}){0,99}$/i, "Use up to 100 product ids with commas between them").optional(),
    search: z.string().trim().min(1).max(120).optional(),
    category: objectIdSchema.optional(),
    isActive: booleanQuerySchema,
    isFeatured: booleanQuerySchema,
    inStockOnly: booleanQuerySchema,
    soldOutOnly: booleanQuerySchema,
    onSale: booleanQuerySchema,
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
    tag: z.string().trim().min(1).max(80).optional(),
    attribute: z.string().trim().min(1).max(600).optional(),
    size: z.string().trim().min(1).max(300).optional(),
    color: z.string().trim().min(1).max(300).optional(),
    sort: z.enum(["relevance", "newest", "price-asc", "price-desc", "name-asc", "featured"]).optional().default("relevance")
  })
}).superRefine((schema, context) => {
  const { minPrice, maxPrice } = schema.query;
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["query", "minPrice"],
      message: "Minimum price cannot be greater than maximum price"
    });
  }
});

export type CreateProductInput = z.infer<typeof createProductSchema>["body"];
export type ProductFiltersQuery = z.infer<typeof productFiltersSchema>["query"];
export type ListProductsQuery = z.infer<typeof listProductsSchema>["query"];
export type ChangeSeveralInput = z.infer<typeof changeSeveralProductsSchema>["body"];
export type UpdateProductInput = z.infer<typeof updateProductSchema>["body"];
