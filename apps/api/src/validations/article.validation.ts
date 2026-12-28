import { z } from "zod";
import { articleStatuses, mostArticleProducts } from "../models/article.model.js";
import { booleanQuerySchema, objectIdSchema, paginationQuerySchema } from "../validators/common.validation.js";

const slugSchema = z
  .string({ required_error: "Article slug is required" })
  .trim()
  .min(1, "Article slug is required")
  .max(200)
  .transform((slug) => slug.toLowerCase())
  .refine((slug) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug), { message: "Article slug must be URL friendly" });

const words = (most: number, name: string) => z.string().trim().max(most, `${name} can have ${most} characters`);
const photo = z.string().trim().url("Photo address must be valid").or(z.literal(""));

const articleBody = z.object({
  title: words(200, "The title").min(1, "Article title is required"),
  slug: slugSchema,
  excerpt: words(400, "The line below the title").default(""),
  // About 3,500 words. The translation of a longer text would not come along with the page.
  content: words(20_000, "The text").min(1, "Article content is required"),
  photo: photo.default(""),
  topic: words(40, "The topic").default(""),
  author: words(80, "The name of the writer").default(""),
  products: z.array(objectIdSchema).max(mostArticleProducts, `An article can show ${mostArticleProducts} products`).default([]),
  metaTitle: words(200, "The title on Google").default(""),
  metaDescription: words(400, "The text on Google").default(""),
  ogImage: photo.default(""),
  status: z.enum(articleStatuses).default("draft"),
  publishedAt: z.coerce.date().nullable().optional()
});

export const createArticleSchema = z.object({ body: articleBody });

export const updateArticleSchema = z.object({
  params: z.object({ id: objectIdSchema }),
  body: articleBody.partial().refine((body) => Object.keys(body).length > 0, { message: "At least one article field is required" })
});

export const articleIdSchema = z.object({ params: z.object({ id: objectIdSchema }) });
export const articleSlugSchema = z.object({ params: z.object({ slug: slugSchema }) });

export const listArticlesSchema = z.object({
  query: z.object({
    ...paginationQuerySchema,
    search: z.string().trim().max(120).optional(),
    status: z.enum(articleStatuses).optional(),
    topic: z.string().trim().max(40).optional(),
    product: objectIdSchema.optional(),
    /** Only what shoppers see now. Visitors always get this. */
    live: booleanQuerySchema
  })
});

export type CreateArticleInput = z.infer<typeof createArticleSchema>["body"];
export type UpdateArticleInput = z.infer<typeof updateArticleSchema>["body"];
export type ListArticlesQuery = z.infer<typeof listArticlesSchema>["query"];
