import type { Request, RequestHandler } from "express";
import {
  approveReturnRequest,
  createReturnRequest,
  deleteReturnRequest,
  getReturnRequestById,
  getReturnRequestSummary,
  getReturnRequestsByCustomer,
  getReturnRequestsByOrder,
  listReturnRequests,
  markRefundProcessed,
  markReturnReceived,
  rejectReturnRequest,
  updateReturnRequest,
  updateReturnRequestStatus
} from "../services/return.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type { DeleteReturnRequestQuery, ListReturnRequestsQuery } from "../validations/return.validation.js";

const optionalUserId = (req: Request) => req.authUser?.userId ?? null;
const adminUserId = (req: Request) => {
  if (!req.authUser) throw new ApiError(401, "Authentication required");
  return req.authUser.userId;
};

export const createReturnRequestController: RequestHandler = async (req, res, next) => { try { sendSuccess(res, 201, "Return/refund request created successfully", { request: await createReturnRequest(req.body, optionalUserId(req)) }); } catch (e) { next(e); } };
export const listReturnRequestsController: RequestHandler = async (req, res, next) => { try { sendSuccess(res, 200, "Return/refund requests fetched successfully", await listReturnRequests(req.query as unknown as ListReturnRequestsQuery)); } catch (e) { next(e); } };
export const getReturnRequestByIdController: RequestHandler = async (req, res, next) => { try { sendSuccess(res, 200, "Return/refund request fetched successfully", { request: await getReturnRequestById(req.params.id ?? "") }); } catch (e) { next(e); } };
export const getReturnRequestsByOrderController: RequestHandler = async (req, res, next) => { try { sendSuccess(res, 200, "Order return/refund requests fetched successfully", await getReturnRequestsByOrder(req.params.orderId ?? "")); } catch (e) { next(e); } };
export const getReturnRequestsByCustomerController: RequestHandler = async (req, res, next) => { try { sendSuccess(res, 200, "Customer return/refund requests fetched successfully", await getReturnRequestsByCustomer(req.params.email ?? "")); } catch (e) { next(e); } };
export const updateReturnRequestController: RequestHandler = async (req, res, next) => { try { sendSuccess(res, 200, "Return/refund request updated successfully", { request: await updateReturnRequest(req.params.id ?? "", req.body, adminUserId(req)) }); } catch (e) { next(e); } };
export const updateReturnRequestStatusController: RequestHandler = async (req, res, next) => { try { sendSuccess(res, 200, "Return/refund request status updated successfully", await updateReturnRequestStatus(req.params.id ?? "", req.body, adminUserId(req))); } catch (e) { next(e); } };
export const approveReturnRequestController: RequestHandler = async (req, res, next) => { try { sendSuccess(res, 200, "Return/refund request approved successfully", await approveReturnRequest(req.params.id ?? "", req.body, adminUserId(req))); } catch (e) { next(e); } };
export const rejectReturnRequestController: RequestHandler = async (req, res, next) => { try { sendSuccess(res, 200, "Return/refund request rejected successfully", await rejectReturnRequest(req.params.id ?? "", req.body, adminUserId(req))); } catch (e) { next(e); } };
export const markReturnReceivedController: RequestHandler = async (req, res, next) => { try { sendSuccess(res, 200, "Returned item marked as received successfully", await markReturnReceived(req.params.id ?? "", req.body, adminUserId(req))); } catch (e) { next(e); } };
export const markRefundProcessedController: RequestHandler = async (req, res, next) => { try { sendSuccess(res, 200, "Refund marked as processed successfully", await markRefundProcessed(req.params.id ?? "", req.body, adminUserId(req))); } catch (e) { next(e); } };
export const getReturnRequestSummaryController: RequestHandler = async (req, res, next) => { try { sendSuccess(res, 200, "Return/refund summary fetched successfully", await getReturnRequestSummary(req.query)); } catch (e) { next(e); } };
export const deleteReturnRequestController: RequestHandler = async (req, res, next) => { try { await deleteReturnRequest(req.params.id ?? "", req.query as unknown as DeleteReturnRequestQuery, adminUserId(req)); sendSuccess(res, 200, "Return/refund request deleted successfully"); } catch (e) { next(e); } };
