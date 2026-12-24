import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { env } from "../config/env.js";
import { ApiError } from "../utils/api-error.js";
import type { GenerateProductCopyInput } from "../validators/productAi.validation.js";

let anthropicClient: Anthropic | null = null;

const getClient = () => {
  if (!env.anthropicApiKey) {
    throw new ApiError(503, "AI copy generation is not configured. Set ANTHROPIC_API_KEY to enable it.");
  }

  if (!anthropicClient) {
    anthropicClient = new Anthropic({ apiKey: env.anthropicApiKey });
  }

  return anthropicClient;
};

export type ProductCopyResult = {
  shortDescription: string;
  description: string;
  metaTitle: string;
  metaDescription: string;
};

const productCopyResultSchema = z.object({
  shortDescription: z.string().trim().min(1),
  description: z.string().trim().min(1),
  metaTitle: z.string().trim().min(1),
  metaDescription: z.string().trim().min(1)
});

const systemPrompt = `You are a senior fashion e-commerce copywriter writing storefront product copy.
Only use facts given to you — never invent materials, sizing, certifications, or claims that were not provided.
Respond with ONLY a single JSON object (no markdown fences, no commentary) with exactly these keys:
- "shortDescription": one punchy sentence, under 160 characters, used on product listing cards.
- "description": 2-4 short paragraphs of plain text separated by a blank line, covering fit, look, and use.
- "metaTitle": under 60 characters, must include the product name.
- "metaDescription": under 155 characters, written to earn clicks from a search results page.`;

const buildUserMessage = (input: GenerateProductCopyInput) => {
  const facts = [
    `Product name: ${input.productName}`,
    input.category ? `Category: ${input.category}` : null,
    typeof input.price === "number" ? `Price: ${input.price}` : null,
    input.keyFeatures?.length ? `Key features/attributes: ${input.keyFeatures.join(", ")}` : null,
    `Desired tone: ${input.tone ?? "premium"}`
  ].filter((line): line is string => Boolean(line));

  return facts.join("\n");
};

const extractResponseText = (message: Anthropic.Message) => {
  const textBlock = message.content.find((block): block is Anthropic.TextBlock => block.type === "text");
  return textBlock?.text ?? "";
};

export const generateProductCopy = async (input: GenerateProductCopyInput): Promise<ProductCopyResult> => {
  const client = getClient();

  let message: Anthropic.Message;
  try {
    message = await client.messages.create({
      model: env.anthropicModel,
      max_tokens: 1024,
      system: systemPrompt,
      messages: [{ role: "user", content: buildUserMessage(input) }]
    });
  } catch {
    throw new ApiError(502, "AI copy generation failed. Please try again.");
  }

  const rawText = extractResponseText(message).trim();

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    throw new ApiError(502, "AI response could not be parsed. Please try again.");
  }

  const result = productCopyResultSchema.safeParse(parsedJson);
  if (!result.success) {
    throw new ApiError(502, "AI response was incomplete. Please try again.");
  }

  return result.data;
};
