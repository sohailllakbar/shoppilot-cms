import type { RequestHandler } from "express";
import { getTranslationSummary, listTranslations, saveTranslations, writeMissingTranslations } from "../services/translation.service.js";
import { sendSuccess } from "../utils/api-response.js";
import type { ListTranslationsQuery } from "../validations/translation.validation.js";

export const getTranslationSummaryController: RequestHandler = async (_req, res, next) => {
  try {
    sendSuccess(res, 200, "Translations counted successfully", await getTranslationSummary());
  } catch (error) {
    next(error);
  }
};

export const listTranslationsController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Texts fetched successfully", await listTranslations(req.query as unknown as ListTranslationsQuery));
  } catch (error) {
    next(error);
  }
};

export const saveTranslationsController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Translations saved successfully", await saveTranslations(req.body));
  } catch (error) {
    next(error);
  }
};

export const writeTranslationsController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Translations written successfully", await writeMissingTranslations(req.body.kind ? [req.body.kind] : undefined));
  } catch (error) {
    next(error);
  }
};
