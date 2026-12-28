import { z } from "zod";
import { finderResults, fitKinds } from "../models/finder.model.js";
import { objectIdSchema } from "../validators/common.validation.js";

const words = (name: string, most: number) => z.string({ required_error: `${name} is empty` }).trim().min(1, `${name} is empty`).max(most, `${name} is too long`);

const fit = z
  .object({ by: z.enum(fitKinds), key: z.string().trim().max(80).optional(), value: z.string().trim().min(1).max(120) })
  .refine(({ by, key }) => by !== "fact" || Boolean(key), "Say which detail of a product this is")
  .refine(({ by, value }) => by !== "category" || /^[a-f\d]{24}$/i.test(value), "This category is not valid")
  .refine(({ by, value }) => by !== "price" || Number(value) > 0, "The price must be a number");

export const saveFinderSchema = z.object({
  body: z
    .object({
      isActive: z.boolean().default(true),
      title: words("The title", 80),
      text: z.string().trim().max(300, "The text is too long").default(""),
      result: z.enum(finderResults).default("products"),
      questions: z
        .array(z.object({ text: words("A question", 160), isMany: z.boolean().default(false), answers: z.array(z.object({ label: words("An answer", 80), fits: z.array(fit).max(10, "One answer can fit up to 10 things").default([]) })).min(2, "A question needs at least 2 answers").max(12, "A question can have up to 12 answers") }))
        .min(1, "Ask at least one question")
        .max(8, "Ask up to 8 questions. More, and people stop"),
      steps: z.array(z.object({ label: words("The name of a step", 60), category: objectIdSchema })).max(8, "A routine can have up to 8 steps").default([])
    })
    .refine(({ result, steps }) => result !== "routine" || steps.length > 0, { path: ["steps"], message: "A routine needs at least one step" })
});

export const findProductsSchema = z.object({ query: z.object({ answers: z.string().max(200).optional().default("") }) });

export type SaveFinderInput = z.infer<typeof saveFinderSchema>["body"];
