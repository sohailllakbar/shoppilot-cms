import mongoose, { type ClientSession, type HydratedDocument, type QueryFilter, type SortOrder } from "mongoose";
import { InvoiceModel } from "../models/invoice.model.js";
import { OrderModel } from "../models/order.model.js";
import { PaymentTransactionModel } from "../models/paymentTransaction.model.js";
import { ReturnRequestHistoryModel, type ReturnRequestHistory } from "../models/returnRequestHistory.model.js";
import { ReturnRequestModel, type ReturnRequest } from "../models/returnRequest.model.js";
import { ApiError } from "../utils/api-error.js";
import { nextDocumentNumber, saveWithNumber } from "../utils/document-number.js";
import { logger } from "../utils/logger.js";
import { roundMoney } from "../utils/money.js";
import { phonePattern } from "../utils/phone-search.js";
import { releaseProductStock } from "../utils/stock.js";
import { GiftCardModel } from "../models/giftCard.model.js";
import { showGiftCards } from "./giftCard.service.js";
import { assertPaidInMoney, giveAsCredit } from "./orderCredits.service.js";
import { sendReturnDecision } from "./orderEmail.service.js";
import { markPaymentAsRefunded, syncInvoicesOfOrder, syncOrderMoney } from "./payment.service.js";
import type {
  ApproveReturnRequestInput,
  CreateReturnRequestInput,
  DeleteReturnRequestQuery,
  ListReturnRequestsQuery,
  MarkReturnReceivedInput,
  MarkReturnRefundedInput,
  RejectReturnRequestInput,
  UpdateReturnRequestInput,
  UpdateReturnRequestStatusInput
} from "../validations/return.validation.js";

type ReturnRequestHistorySnapshot = Pick<ReturnRequest, "_id" | "requestNumber" | "orderId" | "invoiceId" | "requestStatus" | "refundStatus" | "returnStatus" | "approvedRefundAmount" | "refundedAmount">;

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const snapshotReturnRequest = (request: ReturnRequest): ReturnRequestHistorySnapshot => ({
  _id: request._id,
  requestNumber: request.requestNumber,
  orderId: request.orderId,
  invoiceId: request.invoiceId,
  requestStatus: request.requestStatus,
  refundStatus: request.refundStatus,
  returnStatus: request.returnStatus,
  approvedRefundAmount: request.approvedRefundAmount,
  refundedAmount: request.refundedAmount
});

export const generateReturnRequestNumber = async (prefix = "RET") => {
  return nextDocumentNumber(prefix, async (pattern) => (await ReturnRequestModel.findOne({ requestNumber: pattern }).sort({ requestNumber: -1 }).select("requestNumber").lean())?.requestNumber);
};

export const getDefaultStatusesByRequestType = (requestType: string): Pick<ReturnRequest, "requestStatus" | "refundStatus" | "returnStatus"> => {
  const noReturn = ["refund", "cancellation_refund", "partial_refund"].includes(requestType);
  const noRefund = requestType === "exchange";
  return {
    requestStatus: "pending",
    refundStatus: noRefund ? "not_required" : "pending",
    returnStatus: noReturn ? "not_required" : "pending"
  };
};

export const calculateReturnAmounts = (input: CreateReturnRequestInput) => ({
  items: input.items.map((item) => ({
    ...item,
    total: roundMoney(item.total ?? item.quantity * item.unitPrice),
    requestedRefundAmount: roundMoney(item.requestedRefundAmount)
  })),
  requestedRefundAmount: roundMoney(input.requestedRefundAmount),
  orderTotal: roundMoney(input.orderTotal)
});

export const createReturnRequestHistory = async (input: {
  oldRequest?: ReturnRequestHistorySnapshot | null;
  newRequest: ReturnRequestHistorySnapshot;
  actionType: ReturnRequestHistory["actionType"];
  performedBy?: string | null;
  reason?: string;
  note?: string;
}) => {
  return ReturnRequestHistoryModel.create({
    request: input.newRequest._id,
    requestNumber: input.newRequest.requestNumber,
    orderId: input.newRequest.orderId,
    invoiceId: input.newRequest.invoiceId,
    actionType: input.actionType,
    statusBefore: input.oldRequest?.requestStatus ?? "",
    statusAfter: input.newRequest.requestStatus,
    refundStatusBefore: input.oldRequest?.refundStatus ?? "",
    refundStatusAfter: input.newRequest.refundStatus,
    returnStatusBefore: input.oldRequest?.returnStatus ?? "",
    returnStatusAfter: input.newRequest.returnStatus,
    approvedRefundAmountBefore: input.oldRequest?.approvedRefundAmount ?? 0,
    approvedRefundAmountAfter: input.newRequest.approvedRefundAmount,
    refundedAmountBefore: input.oldRequest?.refundedAmount ?? 0,
    refundedAmountAfter: input.newRequest.refundedAmount,
    reason: input.reason ?? "",
    note: input.note ?? "",
    performedBy: input.performedBy ?? null
  });
};

const getRequestOrThrow = async (id: string, session: ClientSession | null = null) => {
  const request = await ReturnRequestModel.findById(id).session(session);
  if (!request) throw new ApiError(404, "Return/refund request not found");
  return request;
};

/** Not awaited: the decision is saved, and a slow mail server must not hold up the admin. */
const tellCustomer = (request: HydratedDocument<ReturnRequest>, before: ReturnRequestHistorySnapshot, credits: Array<{ code: string; amount: number }> = []) => {
  if (request.requestStatus === before.requestStatus) return;
  void sendReturnDecision(request.toObject(), credits).catch((error: unknown) => {
    logger.error("Failed to send return decision email", { error: error instanceof Error ? error.message : String(error), requestId: request.id });
  });
};

const ensureRequestNumberUnique = async (requestNumber: string) => {
  if (await ReturnRequestModel.exists({ requestNumber })) throw new ApiError(409, "Return/refund request number already exists");
};

export const createReturnRequest = async (input: CreateReturnRequestInput, userId?: string | null) => {
  if (input.orderId && !(await OrderModel.exists({ _id: input.orderId }))) throw new ApiError(404, "Order not found");
  if (input.invoiceId && !(await InvoiceModel.exists({ _id: input.invoiceId }))) throw new ApiError(404, "Invoice not found");
  if (input.requestNumber) await ensureRequestNumberUnique(input.requestNumber);
  const amounts = calculateReturnAmounts(input);
  const statuses = getDefaultStatusesByRequestType(input.requestType);
  const request = await saveWithNumber("requestNumber", input.requestNumber, () => generateReturnRequestNumber(input.requestPrefix), (requestNumber) => ReturnRequestModel.create({
    ...input,
    ...amounts,
    ...statuses,
    requestNumber,
    createdBy: userId ?? null,
    updatedBy: userId ?? null
  }));
  await createReturnRequestHistory({ newRequest: snapshotReturnRequest(request), actionType: "create", performedBy: userId });
  return request;
};

/** What the owner still has to do: answer it, wait for the parcel or give money back, or nothing any more. */
export const returnFolders: Record<NonNullable<ListReturnRequestsQuery["folder"]>, ReturnRequest["requestStatus"][]> = {
  open: ["pending", "under_review"],
  waiting: ["approved", "item_received", "refund_processing"],
  finished: ["rejected", "refunded", "completed", "cancelled", "closed"]
};

const countFolders = async () => {
  const [open, waiting, finished] = await Promise.all([returnFolders.open, returnFolders.waiting, returnFolders.finished].map((statuses) => ReturnRequestModel.countDocuments({ requestStatus: { $in: statuses } })));
  return { open, waiting, finished };
};

const buildFilter = (query: ListReturnRequestsQuery): QueryFilter<ReturnRequest> => {
  const filter: QueryFilter<ReturnRequest> = {};
  if (query.requestType) filter.requestType = query.requestType;
  if (query.requestStatus) filter.requestStatus = query.requestStatus;
  else if (query.folder) filter.requestStatus = { $in: returnFolders[query.folder] };
  if (query.refundStatus) filter.refundStatus = query.refundStatus;
  if (query.returnStatus) filter.returnStatus = query.returnStatus;
  if (query.reason) filter.reason = query.reason;
  if (query.customerEmail) filter.customerEmail = query.customerEmail.toLowerCase();
  if (query.orderId) filter.orderId = query.orderId;
  if (query.invoiceId) filter.invoiceId = query.invoiceId;
  if (query.dateFrom || query.dateTo) filter.requestDate = { ...(query.dateFrom ? { $gte: query.dateFrom } : {}), ...(query.dateTo ? { $lte: query.dateTo } : {}) };
  if (query.minAmount || query.maxAmount) filter.requestedRefundAmount = { ...(query.minAmount ? { $gte: query.minAmount } : {}), ...(query.maxAmount ? { $lte: query.maxAmount } : {}) };
  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [{ requestNumber: pattern }, { customerName: pattern }, { customerEmail: pattern }, { customerPhone: phonePattern(query.search) ?? pattern }, { reasonDetails: pattern }, { customerNotes: pattern }, { adminNotes: pattern }, { refundReference: pattern }];
  }
  return filter;
};

const getSummary = async (filter: QueryFilter<ReturnRequest> = {}) => {
  const requests = await ReturnRequestModel.find(filter).select("requestStatus requestedRefundAmount approvedRefundAmount refundedAmount");
  return requests.reduce((summary, request) => {
    summary.total += 1;
    if (request.requestStatus === "pending") summary.pending += 1;
    if (request.requestStatus === "under_review") summary.underReview += 1;
    if (request.requestStatus === "approved") summary.approved += 1;
    if (request.requestStatus === "rejected") summary.rejected += 1;
    if (request.requestStatus === "refunded") summary.refunded += 1;
    if (request.requestStatus === "completed") summary.completed += 1;
    if (request.requestStatus === "cancelled") summary.cancelled += 1;
    summary.totalRequestedAmount = roundMoney(summary.totalRequestedAmount + request.requestedRefundAmount);
    summary.totalApprovedAmount = roundMoney(summary.totalApprovedAmount + request.approvedRefundAmount);
    summary.totalRefundedAmount = roundMoney(summary.totalRefundedAmount + request.refundedAmount);
    return summary;
  }, { total: 0, pending: 0, underReview: 0, approved: 0, rejected: 0, refunded: 0, completed: 0, cancelled: 0, totalRequestedAmount: 0, totalApprovedAmount: 0, totalRefundedAmount: 0 });
};

export const listReturnRequests = async (query: ListReturnRequestsQuery) => {
  const filter = buildFilter(query);
  const skip = (query.page - 1) * query.limit;
  const sort: Record<string, SortOrder> = { [query.sortBy]: query.sortOrder === "asc" ? 1 : -1 };
  const [requests, total, summary, folderCounts] = await Promise.all([
    ReturnRequestModel.find(filter).sort(sort).skip(skip).limit(query.limit),
    ReturnRequestModel.countDocuments(filter),
    getSummary(filter),
    countFolders()
  ]);
  return { requests, pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) }, summary, folders: folderCounts };
};

export const getReturnRequestById = (id: string) => getRequestOrThrow(id);
export const getReturnRequestsByOrder = async (orderId: string) => ({ requests: await ReturnRequestModel.find({ orderId }).sort({ createdAt: -1 }) });
export const getReturnRequestsByCustomer = async (email: string) => ({ requests: await ReturnRequestModel.find({ customerEmail: email.toLowerCase() }).sort({ createdAt: -1 }) });

export const updateReturnRequest = async (id: string, input: UpdateReturnRequestInput, userId: string) => {
  const before = await getRequestOrThrow(id);
  const oldRequest = snapshotReturnRequest(before);
  const request = await ReturnRequestModel.findByIdAndUpdate(id, { ...input, updatedBy: userId }, { returnDocument: "after", runValidators: true });
  if (!request) throw new ApiError(404, "Return/refund request not found");
  await createReturnRequestHistory({ oldRequest, newRequest: snapshotReturnRequest(request), actionType: "update", performedBy: userId });
  return request;
};

export const updateReturnRequestStatus = async (id: string, input: UpdateReturnRequestStatusInput, userId: string) => {
  const request = await getRequestOrThrow(id);
  if (["refunded", "completed", "closed"].includes(request.requestStatus) && input.requestStatus === "pending") throw new ApiError(400, "Completed request cannot be moved back to pending");
  const oldRequest = snapshotReturnRequest(request);
  request.requestStatus = input.requestStatus;
  request.set({ updatedBy: userId });
  await request.save();
  const history = await createReturnRequestHistory({ oldRequest, newRequest: snapshotReturnRequest(request), actionType: "status_change", performedBy: userId, reason: input.reason, note: input.note });
  tellCustomer(request, oldRequest);
  return { request, history };
};

export const approveReturnRequest = async (id: string, input: ApproveReturnRequestInput, userId: string) => {
  const request = await getRequestOrThrow(id);
  if (input.approvedRefundAmount > request.requestedRefundAmount) throw new ApiError(400, "Approved refund amount cannot exceed requested refund amount");
  const oldRequest = snapshotReturnRequest(request);
  request.approvedRefundAmount = roundMoney(input.approvedRefundAmount);
  request.requestStatus = "approved";
  request.refundStatus = request.refundStatus === "not_required" ? "not_required" : "approved";
  request.returnStatus = request.returnStatus === "not_required" ? "not_required" : "awaiting_item";
  request.set({
    approvedBy: userId,
    approvedAt: new Date()
  });
  request.adminNotes = input.adminNotes || request.adminNotes;
  request.refundMethod = input.refundMethod ?? request.refundMethod;
  request.restockAllowed = input.restockAllowed;
  request.set({ updatedBy: userId });
  await request.save();
  const history = await createReturnRequestHistory({ oldRequest, newRequest: snapshotReturnRequest(request), actionType: "approve", performedBy: userId, note: input.note });
  tellCustomer(request, oldRequest);
  return { request, history };
};

export const rejectReturnRequest = async (id: string, input: RejectReturnRequestInput, userId: string) => {
  const request = await getRequestOrThrow(id);
  const oldRequest = snapshotReturnRequest(request);
  request.requestStatus = "rejected";
  request.refundStatus = "rejected";
  if (request.returnStatus !== "not_required") request.returnStatus = "rejected";
  request.set({
    rejectedBy: userId,
    rejectedAt: new Date()
  });
  request.rejectionReason = input.rejectionReason;
  request.adminNotes = input.adminNotes || request.adminNotes;
  request.set({ updatedBy: userId });
  await request.save();
  const history = await createReturnRequestHistory({ oldRequest, newRequest: snapshotReturnRequest(request), actionType: "reject", performedBy: userId, reason: input.rejectionReason, note: input.note });
  tellCustomer(request, oldRequest);
  return { request, history };
};

/** Received items go back on sale once, and never when the order was cancelled, because that returned them already. */
const putBackOnSale = async (request: HydratedDocument<ReturnRequest>, session: ClientSession) => {
  if (!request.restockAllowed || request.restockedAt) return;
  const order = request.orderId ? await OrderModel.findById(request.orderId).select("stockReturned").session(session).lean() : null;
  if (order?.stockReturned) return;
  const items = request.items.filter((item) => item.productId);
  for (const item of items) await releaseProductStock(item.productId!, item.variantId, item.quantity, session);
  if (items.length) request.restockedAt = new Date();
};

export const markReturnReceived = async (id: string, input: MarkReturnReceivedInput, userId: string) => {
  const session = await mongoose.startSession();
  try {
    // The stock and the request change together, or not at all.
    const { request, oldRequest } = await session.withTransaction(async () => {
      const request = await getRequestOrThrow(id, session);
      if (request.requestStatus !== "approved") throw new ApiError(400, "Only approved requests can be marked as received");
      if (request.returnStatus === "not_required") throw new ApiError(400, "This request does not require item return");
      const oldRequest = snapshotReturnRequest(request);
      request.itemReceived = true;
      request.itemReceivedAt = new Date();
      request.set({ receivedBy: userId });
      request.itemCondition = input.itemCondition;
      request.restockAllowed = input.restockAllowed;
      request.returnStatus = "item_received";
      if (request.refundStatus === "approved") request.requestStatus = "refund_processing";
      request.adminNotes = input.adminNotes || request.adminNotes;
      request.set({ updatedBy: userId });
      await putBackOnSale(request, session);
      await request.save({ session });
      return { request, oldRequest };
    });
    const history = await createReturnRequestHistory({ oldRequest, newRequest: snapshotReturnRequest(request), actionType: "mark_received", performedBy: userId, note: input.note });
    return { request, history };
  } finally {
    await session.endSession();
  }
};

/** Records the refund on the payment that brought the money in, so the order, its invoice and the sales figures follow. */
const refundOnPayment = async (request: HydratedDocument<ReturnRequest>, amount: number, userId: string) => {
  if (!request.orderId || amount <= 0) return;
  const payments = await PaymentTransactionModel.find({ orderId: request.orderId, paymentStatus: { $in: ["paid", "verified", "partially_refunded"] } })
    .sort({ createdAt: -1 })
    .select("amount refundedAmount")
    .lean();
  const leftOf = (payment: { amount: number; refundedAmount: number }) => roundMoney(payment.amount - payment.refundedAmount);
  const whole = payments.find((candidate) => leftOf(candidate) >= amount);
  // A part in advance and the rest later are two payments, and together they may be enough.
  if (!whole && roundMoney(payments.reduce((sum, payment) => sum + leftOf(payment), 0)) < amount) return;
  let open = amount;
  for (const payment of whole ? [whole] : payments) {
    const part = Math.min(open, leftOf(payment));
    if (part <= 0) continue;
    await markPaymentAsRefunded(String(payment._id), { refundedAmount: part, refundReference: request.refundReference, note: `Return ${request.requestNumber}` }, userId);
    open = roundMoney(open - part);
  }
};

export const markRefundProcessed = async (id: string, input: MarkReturnRefundedInput, userId: string) => {
  const session = await mongoose.startSession();
  try {
    // In one piece: two clicks at the same moment must not give the credit twice.
    const { request, oldRequest, newlyRefunded, given } = await session.withTransaction(() => writeRefund(id, input, userId, session));
    if (given.length) {
      await showGiftCards();
      if (request.orderId) await syncInvoicesOfOrder(request.orderId, userId);
    } else {
      await refundOnPayment(request, newlyRefunded, userId);
    }
    const history = await createReturnRequestHistory({ oldRequest, newRequest: snapshotReturnRequest(request), actionType: "mark_refunded", performedBy: userId, note: input.note });
    const cards = given.length ? await GiftCardModel.find({ _id: { $in: given.map(({ card }) => card) } }).select("+code").lean() : [];
    tellCustomer(request, oldRequest, given.map(({ card, amount }) => ({ code: cards.find((each) => each._id.equals(card))?.code ?? "", amount })));
    return { request, history };
  } finally {
    await session.endSession();
  }
};

const writeRefund = async (id: string, input: MarkReturnRefundedInput, userId: string, session: ClientSession) => {
  const request = await getRequestOrThrow(id, session);
  if (!["approved", "item_received", "refund_processing"].includes(request.requestStatus)) throw new ApiError(400, "Request must be approved before refund is processed");
  if (input.refundedAmount > request.approvedRefundAmount) throw new ApiError(400, "Refunded amount cannot exceed approved refund amount");
  const oldRequest = snapshotReturnRequest(request);
  const newlyRefunded = roundMoney(input.refundedAmount - request.refundedAmount);
  const isCredit = (input.refundMethod ?? request.refundMethod) === "store_credit" && newlyRefunded > 0;
  if (!isCredit && request.orderId && newlyRefunded > 0) await assertPaidInMoney(request.orderId, newlyRefunded, session);
  const given = isCredit ? await giveAsCredit(request, newlyRefunded, userId, session) : [];
  request.refundedAmount = roundMoney(input.refundedAmount);
  request.refundStatus = request.refundedAmount === request.approvedRefundAmount ? "refunded" : "partially_refunded";
  request.requestStatus = request.refundStatus === "refunded" ? "refunded" : "refund_processing";
  if (request.returnStatus === "item_received") request.returnStatus = "completed";
  request.refundProcessedAt = new Date();
  request.set({ refundProcessedBy: userId });
  request.refundMethod = input.refundMethod ?? request.refundMethod;
  request.refundReference = input.refundReference || request.refundReference;
  request.adminNotes = input.adminNotes || request.adminNotes;
  request.set({ updatedBy: userId });
  await request.save({ session });
  if (isCredit && request.orderId) await syncOrderMoney(request.orderId, session);
  return { request, oldRequest, newlyRefunded, given };
};

export const getReturnRequestSummary = async (query: { dateFrom?: Date; dateTo?: Date }) => {
  const filter: QueryFilter<ReturnRequest> = {};
  if (query.dateFrom || query.dateTo) filter.requestDate = { ...(query.dateFrom ? { $gte: query.dateFrom } : {}), ...(query.dateTo ? { $lte: query.dateTo } : {}) };
  const [summary, recentRequests] = await Promise.all([getSummary(filter), ReturnRequestModel.find(filter).sort({ createdAt: -1 }).limit(10)]);
  return {
    summary: {
      totalRequests: summary.total,
      pendingRequests: summary.pending,
      underReviewRequests: summary.underReview,
      approvedRequests: summary.approved,
      rejectedRequests: summary.rejected,
      refundedRequests: summary.refunded,
      completedRequests: summary.completed,
      cancelledRequests: summary.cancelled,
      totalRequestedAmount: summary.totalRequestedAmount,
      totalApprovedAmount: summary.totalApprovedAmount,
      totalRefundedAmount: summary.totalRefundedAmount
    },
    recentRequests
  };
};

export const deleteReturnRequest = async (id: string, query: DeleteReturnRequestQuery, userId: string) => {
  const request = await getRequestOrThrow(id);
  if (!query.force && ["refunded", "completed"].includes(request.requestStatus)) throw new ApiError(400, "Completed or refunded request cannot be deleted");
  const oldRequest = snapshotReturnRequest(request);
  await createReturnRequestHistory({ oldRequest, newRequest: snapshotReturnRequest(request), actionType: "delete", performedBy: userId });
  await ReturnRequestModel.findByIdAndDelete(id);
};
