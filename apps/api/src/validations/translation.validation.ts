import { z } from "zod";

// Same list as textKinds in services/translation.service.ts.
const kind = z.enum(["home", "menu", "products", "groups", "pages", "questions", "offers", "shop"]);

export const listTranslationsSchema = z.object({
  query: z.object({
    kind,
    show: z.enum(["missing", "done", "all"]).default("missing"),
    search: z.string().trim().max(100).default(""),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(200).default(30)
  })
});

export const saveTranslationsSchema = z.object({
  body: z.object({
    by: z.enum(["hand", "file"]).default("hand"),
    items: z.array(z.object({ source: z.string().min(1, "The text to translate is missing").max(50_000), text: z.string().max(100_000, "This text is too long") })).min(1, "There is nothing to save").max(200, "Save up to 200 texts at once")
  })
});

export const writeTranslationsSchema = z.object({ body: z.object({ kind: kind.optional() }) });

export type ListTranslationsQuery = z.infer<typeof listTranslationsSchema>["query"];
export type SaveTranslationsInput = z.infer<typeof saveTranslationsSchema>["body"];
