import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { env } from "../config/env.js";
import type { StoreTypeId } from "../models/settings.model.js";
import { ApiError } from "../utils/api-error.js";
import type { GenerateProductCopyInput } from "../validators/productAi.validation.js";
import { getStoreSettings } from "./settings.service.js";

let anthropicClient: Anthropic | null = null;

export const getAiClient = () => {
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

/** What a shop sells, and what its shoppers want to read about. */
const trades: Record<StoreTypeId, { sells: string; covers: string; careful?: string }> = {
  clothes: { sells: "clothes", covers: "fit, look, and use" },
  jewellery: { sells: "jewellery", covers: "look, material, and occasion", careful: "Never name a metal, purity or stone that was not provided." },
  skincare: { sells: "skin care and beauty products", covers: "who it is for, how it feels, and how to use it", careful: "Never promise a medical effect: no healing, curing, or treating of acne, eczema or any other condition." },
  haircare: { sells: "hair care products", covers: "which hair it is for, how it feels, and how to use it", careful: "Never promise a medical effect, such as regrowing hair or curing dandruff." },
  shoes: { sells: "shoes and bags", covers: "look, comfort, and use" },
  perfume: { sells: "perfume", covers: "how it smells, when to wear it, and for whom", careful: "Never name a scent note that was not provided." },
  home: { sells: "things for the home and gifts", covers: "look, size, and where it fits" },
  electronics: { sells: "electronics", covers: "what it does, what it works with, and what is in the box", careful: "Never invent a number, such as battery life or power." },
  other: { sells: "the products named below", covers: "what it is, who it is for, and how to use it" }
};

export const productCopyPrompt = (type: StoreTypeId) => `You are a senior e-commerce copywriter writing product copy for an online shop that sells ${trades[type].sells}.
Only use facts given to you — never invent materials, sizing, certifications, or claims that were not provided.${trades[type].careful ? `\n${trades[type].careful}` : ""}
Respond with ONLY a single JSON object (no markdown fences, no commentary) with exactly these keys:
- "shortDescription": one punchy sentence, under 160 characters, used on product listing cards.
- "description": 2-4 short paragraphs of plain text separated by a blank line, covering ${trades[type].covers}.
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
  const client = getAiClient();
  const { storeType } = await getStoreSettings();

  let message: Anthropic.Message;
  try {
    message = await client.messages.create({
      model: env.anthropicModel,
      max_tokens: 1024,
      system: productCopyPrompt(storeType ?? "clothes"),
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
