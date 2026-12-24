import type { RequestHandler } from "express";
import { generateProductCopy } from "../services/productAi.service.js";
import { sendSuccess } from "../utils/api-response.js";
import type { GenerateProductCopyInput } from "../validators/productAi.validation.js";

export const generateProductCopyController: RequestHandler = async (req, res, next) => {
  try {
    const copy = await generateProductCopy(req.body as GenerateProductCopyInput);

    sendSuccess(res, 200, "Product copy generated successfully", copy);
  } catch (error) {
    next(error);
  }
};
