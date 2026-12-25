import type { Request, RequestHandler } from "express";
import {
  calculateTaxAndFees,
  createTaxRule,
  deleteTaxRule,
  getTaxRuleById,
  getTaxSummary,
  listActiveTaxRules,
  listTaxRules,
  previewCheckoutTax,
  updateTaxRule,
  updateTaxRuleStatus
} from "../services/tax.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type { ActiveTaxRulesQuery, ListTaxRulesQuery } from "../validations/tax.validation.js";

const readAuthUserId = (req: Request) => {
  if (!req.authUser) throw new ApiError(401, "Authentication required");
  return req.authUser.userId;
};

export const createTaxRuleController: RequestHandler = async (req, res, next) => {
  try { sendSuccess(res, 201, "Tax rule created successfully", { rule: await createTaxRule(req.body, readAuthUserId(req)) }); } catch (error) { next(error); }
};
export const listTaxRulesController: RequestHandler = async (req, res, next) => {
  try { sendSuccess(res, 200, "Tax rules fetched successfully", await listTaxRules(req.query as unknown as ListTaxRulesQuery)); } catch (error) { next(error); }
};
export const listActiveTaxRulesController: RequestHandler = async (req, res, next) => {
  try { sendSuccess(res, 200, "Active tax rules fetched successfully", await listActiveTaxRules(req.query as unknown as ActiveTaxRulesQuery)); } catch (error) { next(error); }
};
export const getTaxRuleByIdController: RequestHandler = async (req, res, next) => {
  try { sendSuccess(res, 200, "Tax rule fetched successfully", { rule: await getTaxRuleById(req.params.id ?? "") }); } catch (error) { next(error); }
};
export const updateTaxRuleController: RequestHandler = async (req, res, next) => {
  try { sendSuccess(res, 200, "Tax rule updated successfully", { rule: await updateTaxRule(req.params.id ?? "", req.body, readAuthUserId(req)) }); } catch (error) { next(error); }
};
export const updateTaxRuleStatusController: RequestHandler = async (req, res, next) => {
  try { sendSuccess(res, 200, "Tax rule status updated successfully", { rule: await updateTaxRuleStatus(req.params.id ?? "", req.body.isActive, readAuthUserId(req)) }); } catch (error) { next(error); }
};
export const deleteTaxRuleController: RequestHandler = async (req, res, next) => {
  try { await deleteTaxRule(req.params.id ?? ""); sendSuccess(res, 200, "Tax rule deleted successfully"); } catch (error) { next(error); }
};
export const calculateTaxController: RequestHandler = async (req, res, next) => {
  try { sendSuccess(res, 200, "Tax calculated successfully", await calculateTaxAndFees(req.body, req.authUser?.userId)); } catch (error) { next(error); }
};
export const checkoutPreviewController: RequestHandler = async (req, res, next) => {
  try { sendSuccess(res, 200, "Checkout total preview calculated successfully", await calculateTaxAndFees(req.body, req.authUser?.userId)); } catch (error) { next(error); }
};
export const previewTaxController: RequestHandler = async (req, res, next) => {
  try { sendSuccess(res, 200, "Tax preview calculated successfully", { quote: await previewCheckoutTax(req.body) }); } catch (error) { next(error); }
};
export const getTaxSummaryController: RequestHandler = async (_req, res, next) => {
  try { sendSuccess(res, 200, "Tax summary fetched successfully", await getTaxSummary()); } catch (error) { next(error); }
};
