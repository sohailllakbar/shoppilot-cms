import { z } from "zod";
import { faqCategories } from "../models/faq.model.js";
import { pageSectionDataSources, pageSectionLayouts, pageSectionTypes } from "../models/pageSection.model.js";
import { booleanQuerySchema, paginationQuerySchema } from "../validators/common.validation.js";
import { linkSchema } from "./heroCore.validation.js";

const objectIdRegex = /^[a-f\d]{24}$/i;
const optionalString = z.string().trim().optional();
const optionalUrlOrEmpty = (message: string) => z.string().trim().url(message).or(z.literal("")).optional();
const optionalObjectId = (message: string) => z.string().trim().regex(objectIdRegex, message).nullable().optional();
const objectIdArray = z.array(z.string().trim().regex(objectIdRegex, "Invalid product ID")).optional().default([]);

const pageKeySchema = z
  .string({ required_error: "Page key is required" })
  .trim()
  .min(1, "Page key is required")
  .transform((value) => value.toLowerCase());

const settingsId = z.string().trim().regex(objectIdRegex, "Please choose the product again");
const percent = z.number().min(0).max(100);

export const productTabSources = ["latest_products", "featured_products", "sale_products", "category_products"] as const;

export const productTabsSettingsSchema = z.object({
  tabs: z
    .array(
      z
        .object({
          label: z.string().trim().min(1, "Please write a name on every tab").max(40, "A tab name can have 40 letters"),
          source: z.enum(productTabSources),
          category: z.string().trim().regex(objectIdRegex, "Please choose the category again").nullable().optional().default(null)
        })
        .refine((tab) => tab.source !== "category_products" || tab.category, { message: "Please choose a category for this tab" })
    )
    .min(1, "Please add a tab")
    .max(6, "You can have 6 tabs")
});

const photoAddress = z.string().trim().max(2000).regex(/^https?:\/\/\S+$/i, "Please choose the photo again");
const words = (most: number, name: string) => z.string().trim().max(most, `${name} can have ${most} letters`);
const blockTone = z.enum(["light", "soft", "dark"]).optional();

/** The blocks whose own settings must have the right shape. The settings of the others are free. */
const settingsSchemas: Partial<Record<(typeof pageSectionTypes)[number], z.ZodTypeAny>> = {
  // Where each product is on the photo, in percent from the left and from the top.
  shop_look: z.object({ points: z.array(z.object({ product: settingsId, x: percent, y: percent })).max(8, "You can mark 8 products") }),
  product_tabs: productTabsSettingsSchema,
  shop_videos: z.object({
    videos: z
      .array(z.object({ url: z.string().trim().url("A video link is not complete").startsWith("https://", "A video link must start with https://").max(500), product: settingsId }))
      .min(1, "Please add a video")
      .max(12, "You can have 12 videos")
  }),
  // The names of the icons are the ones of packages/shared/src/homeBlocks/blockSettings.ts.
  promise_line: z.object({
    items: z
      .array(z.object({ text: words(70, "A promise").min(1, "Please write something in every line, or remove it"), icon: z.enum(["none", "truck", "returns", "cash", "shield", "gift", "leaf", "heart", "star", "chat"]).optional() }))
      .min(1, "Please write a promise")
      .max(8, "You can have 8 promises"),
    tone: blockTone,
    speed: z.enum(["slow", "normal", "fast"]).optional()
  }),
  need_links: z.object({
    items: z
      .array(z.object({ label: words(40, "A name").min(1, "Please give every choice a name"), image: photoAddress.or(z.literal("")).optional(), link: linkSchema.refine((link) => link.type !== "none" && link.value.trim(), { message: "Please choose where every choice goes" }) }))
      .min(1, "Please add a choice")
      .max(12, "You can have 12 choices"),
    shape: z.enum(["round", "tall", "words"]).optional()
  }),
  before_after: z.object({
    before: photoAddress,
    after: photoAddress,
    beforeLabel: words(24, "The word on the first photo").optional(),
    afterLabel: words(24, "The word on the second photo").optional(),
    note: words(200, "The small line").optional(),
    ratio: z.number().min(0.4).max(3).optional()
  }),
  story: z.object({
    side: z.enum(["left", "right"]).optional(),
    tone: blockTone,
    link: linkSchema.optional(),
    facts: z.array(z.object({ big: words(16, "A fact").min(1, "Please fill in every fact, or remove it"), small: words(60, "The line under a fact") })).max(3, "You can have 3 facts").optional()
  }),
  content: z.object({ align: z.enum(["left", "center"]).optional(), tone: blockTone }),
  // Older sections have other settings, or none.
  faqs: z.object({ most: z.number().int().min(2).max(12, "You can show 12 questions").optional(), topic: z.enum([...faqCategories, ""]).optional() }),
  journal: z.object({ most: z.number().int().min(2).max(6, "You can show 6 articles").optional(), topic: words(40, "The topic").optional() })
};

const checkSettings = (body: { type?: (typeof pageSectionTypes)[number]; settings?: unknown }, context: z.RefinementCtx) => {
  if (!body.type || body.settings === undefined) return;
  const checked = settingsSchemas[body.type]?.safeParse(body.settings);
  if (checked && !checked.success) for (const issue of checked.error.issues) context.addIssue({ ...issue, path: ["settings", ...issue.path] });
};

const pageSectionBodySchema = z.object({
  pageKey: pageKeySchema,
  type: z.enum(pageSectionTypes, { required_error: "Section type is required" }),
  title: optionalString.default(""),
  subtitle: optionalString.default(""),
  description: optionalString.default(""),
  image: optionalUrlOrEmpty("Section image URL must be valid").default(""),
  buttonText: optionalString.default(""),
  buttonLink: optionalString.default(""),
  dataSource: z.enum(pageSectionDataSources).optional().default("manual"),
  linkedCategory: optionalObjectId("Invalid category ID").default(null),
  linkedProducts: objectIdArray,
  linkedBanner: optionalObjectId("Invalid banner ID").default(null),
  layout: z.enum(pageSectionLayouts).optional().default("grid"),
  sortOrder: z.number().min(0, "Sort order cannot be negative").optional().default(0),
  isActive: z.boolean().optional().default(true),
  settings: z.record(z.unknown()).optional().default({})
});

export const createPageSectionSchema = z.object({
  body: pageSectionBodySchema.superRefine(checkSettings)
});

export const listPageSectionsSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    pageKey: z.string().trim().optional(),
    search: z.string().trim().max(120).optional(),
    type: z.enum(pageSectionTypes).optional(),
    isActive: booleanQuerySchema,
    sortBy: z.enum(["createdAt", "updatedAt", "title", "sortOrder"]).optional().default("sortOrder"),
    sortOrder: z.enum(["asc", "desc"]).optional().default("asc")
  })
});

export const listActivePageSectionsSchema = z.object({
  query: z.object({
    pageKey: z.string().trim().default("home")
  })
});

export const pageSectionIdSchema = z.object({
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid page section ID")
  })
});

export const updatePageSectionSchema = z.object({
  params: pageSectionIdSchema.shape.params,
  body: pageSectionBodySchema.partial().refine((body) => Object.keys(body).length > 0, {
    message: "At least one section field is required"
  }).superRefine(checkSettings)
});

export const reorderPageSectionsSchema = z.object({
  body: z.object({
    pageKey: pageKeySchema,
    ids: z
      .array(z.string().regex(objectIdRegex, "Invalid page section ID"))
      .min(1, "At least one section is required")
      .max(100, "Too many sections")
      .refine((ids) => new Set(ids).size === ids.length, { message: "Each section can be in the list only once" })
  })
});

export const updatePageSectionStatusSchema = z.object({
  params: pageSectionIdSchema.shape.params,
  body: z.object({
    isActive: z.boolean({ required_error: "Section status is required" })
  })
});

export type CreatePageSectionInput = z.infer<typeof createPageSectionSchema>["body"];
export type ListPageSectionsQuery = z.infer<typeof listPageSectionsSchema>["query"];
export type ListActivePageSectionsQuery = z.infer<typeof listActivePageSectionsSchema>["query"];
export type UpdatePageSectionInput = z.infer<typeof updatePageSectionSchema>["body"];
export type ReorderPageSectionsInput = z.infer<typeof reorderPageSectionsSchema>["body"];
export type UpdatePageSectionStatusInput = z.infer<typeof updatePageSectionStatusSchema>["body"];
