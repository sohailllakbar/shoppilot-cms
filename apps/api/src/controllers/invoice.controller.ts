import type { Request, RequestHandler } from "express";
import {
  cancelInvoice,
  createInvoice,
  createInvoiceForOrder,
  deleteInvoice,
  getInvoiceById,
  getInvoiceByNumber,
  getInvoiceSummary,
  getInvoicesByOrder,
  listInvoices,
  markInvoicePaid,
  markInvoiceUnpaid,
  updateInvoice,
  updateInvoiceStatus
} from "../services/invoice.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type { DeleteInvoiceQuery, ListInvoicesQuery } from "../validations/invoice.validation.js";

const userId = (req: Request) => {
  if (!req.authUser) throw new ApiError(401, "Authentication required");
  return req.authUser.userId;
};

export const createInvoiceController: RequestHandler = async (req, res, next) => { try { sendSuccess(res, 201, "Invoice created successfully", { invoice: await createInvoice(req.body, userId(req)) }); } catch (e) { next(e); } };
export const createInvoiceForOrderController: RequestHandler = async (req, res, next) => {
  try {
    const { invoice, created } = await createInvoiceForOrder(req.params.orderId ?? "", userId(req));
    sendSuccess(res, created ? 201 : 200, created ? "Invoice created successfully" : "This order already has an invoice", { invoice });
  } catch (error) {
    next(error);
  }
};
export const listInvoicesController: RequestHandler = async (req, res, next) => { try { sendSuccess(res, 200, "Invoices fetched successfully", await listInvoices(req.query as unknown as ListInvoicesQuery)); } catch (e) { next(e); } };
export const getInvoiceByIdController: RequestHandler = async (req, res, next) => { try { sendSuccess(res, 200, "Invoice fetched successfully", { invoice: await getInvoiceById(req.params.id ?? "") }); } catch (e) { next(e); } };
export const getInvoiceByNumberController: RequestHandler = async (req, res, next) => { try { sendSuccess(res, 200, "Invoice fetched successfully", { invoice: await getInvoiceByNumber(req.params.invoiceNumber ?? "") }); } catch (e) { next(e); } };
export const getInvoicesByOrderController: RequestHandler = async (req, res, next) => { try { sendSuccess(res, 200, "Order invoices fetched successfully", await getInvoicesByOrder(req.params.orderId ?? "")); } catch (e) { next(e); } };
export const updateInvoiceController: RequestHandler = async (req, res, next) => { try { sendSuccess(res, 200, "Invoice updated successfully", { invoice: await updateInvoice(req.params.id ?? "", req.body, userId(req)) }); } catch (e) { next(e); } };
export const updateInvoiceStatusController: RequestHandler = async (req, res, next) => { try { sendSuccess(res, 200, "Invoice status updated successfully", await updateInvoiceStatus(req.params.id ?? "", req.body, userId(req))); } catch (e) { next(e); } };
export const markInvoicePaidController: RequestHandler = async (req, res, next) => { try { sendSuccess(res, 200, "Invoice payment recorded successfully", await markInvoicePaid(req.params.id ?? "", req.body, userId(req))); } catch (e) { next(e); } };
export const markInvoiceUnpaidController: RequestHandler = async (req, res, next) => { try { sendSuccess(res, 200, "Invoice marked as unpaid successfully", await markInvoiceUnpaid(req.params.id ?? "", req.body, userId(req))); } catch (e) { next(e); } };
export const cancelInvoiceController: RequestHandler = async (req, res, next) => { try { sendSuccess(res, 200, "Invoice cancelled successfully", await cancelInvoice(req.params.id ?? "", req.body, userId(req))); } catch (e) { next(e); } };
export const getInvoiceSummaryController: RequestHandler = async (req, res, next) => { try { sendSuccess(res, 200, "Invoice summary fetched successfully", await getInvoiceSummary(req.query)); } catch (e) { next(e); } };
export const deleteInvoiceController: RequestHandler = async (req, res, next) => { try { await deleteInvoice(req.params.id ?? "", req.query as unknown as DeleteInvoiceQuery, userId(req)); sendSuccess(res, 200, "Invoice deleted successfully"); } catch (e) { next(e); } };
