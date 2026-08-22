import { z } from "zod";

export const globalSearchSchema = z.object({
  query: z.object({
    q: z.string().trim().max(120, "Search query is too long").optional().default("")
  })
});

export type GlobalSearchQuery = z.infer<typeof globalSearchSchema>["query"];
