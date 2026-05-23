import type { FilterQuery, SortOrder } from "mongoose";
import { InvoiceModel } from "../models/invoice.model.js";
import { OrderModel } from "../models/order.model.js";
import { PaymentHistoryModel } from "../models/paymentHistory.model.js";
import { PaymentTransactionModel, type PaymentTransaction } from "../models/paymentTransaction.model.js";
import { ApiError } from "../utils/api-error.js";
import type {
  CreatePaymentInput,
  DeletePaymentQuery,
  ListPaymentsQuery,
  MarkPaymentFailedInput,
  MarkPaymentPaidInput,
  MarkPaymentRefundedInput,
  PaymentHistoryQuery,
  PaymentSummaryQuery,
  UpdatePaymentInput,
  UpdatePaymentStatusInput
} from "../validations/payment.validation.js";

type PaymentSnapshot = {
  _id?: unknown;
  transactionNumber?: string;
  orderId?: unknown;
  invoiceId?: unknown;
  paymentStatus: string;
  amount: number;
  refundedAmount: number;
};

const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

const snapshotPayment = (payment: PaymentTransaction): PaymentSnapshot => ({
  _id: payment._id,
  transactionNumber: payment.transactionNumber,
  orderId: payment.orderId,
  invoiceId: payment.invoiceId,
  paymentStatus: payment.paymentStatus,
  amount: payment.amount,
  refundedAmount: payment.refundedAmount
});

export const generatePaymentTransactionNumber = async (prefix = "PAY") => {
  const year = new Date().getFullYear();
  const count = await PaymentTransactionModel.countDocuments({ transactionNumber: new RegExp(`^${prefix}-${year}-`) });
  return `${prefix}-${year}-${String(count + 1).padStart(6, "0")}`;
};

const createPaymentHistory = async (input: {
  oldPayment?: PaymentSnapshot | null;
  newPayment: PaymentSnapshot;
  actionType: string;
  reason?: string;
  note?: string;
  performedBy: string;
}) => {
  return PaymentHistoryModel.create({
    payment: input.newPayment._id,
    transactionNumber: input.newPayment.transactionNumber,
    orderId: input.newPayment.orderId,
    invoiceId: input.newPayment.invoiceId,
    actionType: input.actionType,
    statusBefore: input.oldPayment?.paymentStatus ?? "",
    statusAfter: input.newPayment.paymentStatus,
    amountBefore: input.oldPayment?.amount ?? 0,
    amountAfter: input.newPayment.amount,
    refundedAmountBefore: input.oldPayment?.refundedAmount ?? 0,
    refundedAmountAfter: input.newPayment.refundedAmount,
    reason: input.reason ?? "",
    note: input.note ?? "",
    performedBy: input.performedBy
  });
};

const getPaymentOrThrow = async (id: string) => {
  const payment = await PaymentTransactionModel.findById(id);
  if (!payment) throw new ApiError(404, "Payment transaction not found");
  return payment;
};

const allowedStatusTransitions: Record<string, string[]> = {
  pending: ["authorized", "paid", "failed", "cancelled"],
  authorized: ["paid", "failed", "cancelled"],
  paid: ["partially_refunded", "refunded"],
  verified: ["partially_refunded", "refunded"],
  partially_refunded: ["refunded"],
  refunded: [],
  failed: [],
  cancelled: []
};

const assertStatusTransitionAllowed = (currentStatus: string, nextStatus: string, force = false) => {
  if (currentStatus === nextStatus) return;
  if (force) return;

  if (!allowedStatusTransitions[currentStatus]?.includes(nextStatus)) {
    throw new ApiError(400, `Payment status cannot transition from ${currentStatus} to ${nextStatus}`);
  }
};

const syncLinkedPaymentStatus = async (payment: PaymentTransaction, userId: string) => {
  if (payment.orderId) {
    const order = await OrderModel.findById(payment.orderId).select("totalAmount paymentStatus");
    const payments = await PaymentTransactionModel.find({ orderId: payment.orderId }).select("paymentStatus amount refundedAmount");
    const netPaid = roundMoney(payments.reduce((sum, item) => {
      if (!["paid", "verified", "partially_refunded", "refunded"].includes(item.paymentStatus)) return sum;
      return sum + Math.max(0, item.amount - item.refundedAmount);
    }, 0));
    const hasRefund = payments.some((item) => ["partially_refunded", "refunded"].includes(item.paymentStatus));
    const hasSuccessfulPayment = payments.some((item) => ["paid", "verified", "partially_refunded", "refunded"].includes(item.paymentStatus));
    const hasFailedPayment = payments.some((item) => item.paymentStatus === "failed");

    if (order && netPaid >= order.totalAmount) {
      await OrderModel.findByIdAndUpdate(payment.orderId, { paymentStatus: "paid" });
    } else if (order && hasRefund && netPaid <= 0) {
      await OrderModel.findByIdAndUpdate(payment.orderId, { paymentStatus: "refunded" });
    } else if (hasFailedPayment && !hasSuccessfulPayment) {
      await OrderModel.findByIdAndUpdate(payment.orderId, { paymentStatus: "failed" });
    }
  }

  if (payment.invoiceId) {
    const invoice = await InvoiceModel.findById(payment.invoiceId);
    if (!invoice) return;

    const payments = await PaymentTransactionModel.find({ invoiceId: payment.invoiceId }).select("paymentStatus amount refundedAmount");
    const netPaid = roundMoney(payments.reduce((sum, item) => {
      if (!["paid", "verified", "partially_refunded", "refunded"].includes(item.paymentStatus)) return sum;
      return sum + Math.max(0, item.amount - item.refundedAmount);
    }, 0));
    const amountPaid = Math.min(netPaid, invoice.grandTotal);
    const amountDue = roundMoney(invoice.grandTotal - amountPaid);
    const hasRefund = payments.some((item) => ["partially_refunded", "refunded"].includes(item.paymentStatus));
    const hasSuccessfulPayment = payments.some((item) => ["paid", "verified", "partially_refunded", "refunded"].includes(item.paymentStatus));
    const hasFailedPayment = payments.some((item) => item.paymentStatus === "failed");

    if (hasRefund && amountPaid <= 0) {
      await InvoiceModel.findByIdAndUpdate(payment.invoiceId, {
        amountPaid: 0,
        amountDue: invoice.grandTotal,
        paymentStatus: "refunded",
        invoiceStatus: "refunded",
        paymentReference: payment.refundReference || payment.paymentReference,
        updatedBy: userId
      });
    } else if (amountDue === 0) {
      await InvoiceModel.findByIdAndUpdate(payment.invoiceId, {
        amountPaid,
        amountDue,
        paymentStatus: "paid",
        invoiceStatus: "paid",
        paymentMethod: payment.paymentMethod,
        paymentReference: payment.paymentReference,
        paidAt: payment.verifiedAt ?? new Date(),
        updatedBy: userId
      });
    } else if (amountPaid > 0) {
      await InvoiceModel.findByIdAndUpdate(payment.invoiceId, {
        amountPaid,
        amountDue,
        paymentStatus: "partially_paid",
        invoiceStatus: "partially_paid",
        paymentReference: payment.refundReference || payment.paymentReference,
        updatedBy: userId
      });
    } else if (hasFailedPayment && !hasSuccessfulPayment) {
      await InvoiceModel.findByIdAndUpdate(payment.invoiceId, {
        paymentStatus: "failed",
        updatedBy: userId
      });
    }
  }
};

const ensureTransactionNumberUnique = async (transactionNumber: string) => {
  if (await PaymentTransactionModel.exists({ transactionNumber })) {
    throw new ApiError(409, "Payment transaction number already exists");
  }
};

const validateReferences = async (input: { orderId?: string | null; invoiceId?: string | null }) => {
  if (input.orderId && !(await OrderModel.exists({ _id: input.orderId }))) throw new ApiError(404, "Order not found");
  if (input.invoiceId && !(await InvoiceModel.exists({ _id: input.invoiceId }))) throw new ApiError(404, "Invoice not found");
};

export const createPaymentTransaction = async (input: CreatePaymentInput, userId: string) => {
  await validateReferences(input);
  const transactionNumber = input.transactionNumber ?? (await generatePaymentTransactionNumber(input.transactionPrefix));
  await ensureTransactionNumberUnique(transactionNumber);
  const amount = roundMoney(input.amount);
  const refundedAmount = roundMoney(input.refundedAmount);
  if (refundedAmount > amount) throw new ApiError(400, "Refunded amount cannot exceed payment amount");

  const payment = await PaymentTransactionModel.create({
    ...input,
    transactionNumber,
    amount,
    refundedAmount,
    verifiedAt: ["paid", "verified"].includes(input.paymentStatus) ? new Date() : null,
    verifiedBy: ["paid", "verified"].includes(input.paymentStatus) ? userId : null,
    failedAt: input.paymentStatus === "failed" ? new Date() : null,
    createdBy: userId,
    updatedBy: userId
  });
  await createPaymentHistory({ newPayment: snapshotPayment(payment), actionType: "create", performedBy: userId });
  await syncLinkedPaymentStatus(payment, userId);
  return payment;
};

const buildFilter = (query: ListPaymentsQuery): FilterQuery<PaymentTransaction> => {
  const filter: FilterQuery<PaymentTransaction> = {};
  if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
  if (query.paymentMethod) filter.paymentMethod = query.paymentMethod;
  if (query.paymentProvider) filter.paymentProvider = query.paymentProvider;
  if (query.customerEmail) filter.customerEmail = query.customerEmail;
  if (query.orderId) filter.orderId = query.orderId;
  if (query.invoiceId) filter.invoiceId = query.invoiceId;
  if (query.dateFrom || query.dateTo) filter.transactionDate = { ...(query.dateFrom ? { $gte: query.dateFrom } : {}), ...(query.dateTo ? { $lte: query.dateTo } : {}) };
  if (query.minAmount || query.maxAmount) filter.amount = { ...(query.minAmount ? { $gte: query.minAmount } : {}), ...(query.maxAmount ? { $lte: query.maxAmount } : {}) };
  if (query.search) {
    const pattern = new RegExp(query.search, "i");
    filter.$or = [
      { transactionNumber: pattern },
      { customerName: pattern },
      { customerEmail: pattern },
      { customerPhone: pattern },
      { paymentReference: pattern },
      { gatewayTransactionId: pattern },
      { notes: pattern },
      { internalNotes: pattern }
    ];
  }
  return filter;
};

const getListSummary = async (filter: FilterQuery<PaymentTransaction> = {}) => {
  const payments = await PaymentTransactionModel.find(filter).select("paymentStatus amount refundedAmount");
  return payments.reduce(
    (summary, payment) => {
      summary.total += 1;
      if (payment.paymentStatus === "pending") summary.pending += 1;
      if (["paid", "verified"].includes(payment.paymentStatus)) summary.paid += 1;
      if (payment.paymentStatus === "failed") summary.failed += 1;
      if (["refunded", "partially_refunded"].includes(payment.paymentStatus)) summary.refunded += 1;
      summary.totalAmount = roundMoney(summary.totalAmount + payment.amount);
      summary.totalRefunded = roundMoney(summary.totalRefunded + payment.refundedAmount);
      return summary;
    },
    { total: 0, pending: 0, paid: 0, failed: 0, refunded: 0, totalAmount: 0, totalRefunded: 0 }
  );
};

export const listPaymentTransactions = async (query: ListPaymentsQuery) => {
  const filter = buildFilter(query);
  const skip = (query.page - 1) * query.limit;
  const sort: Record<string, SortOrder> = { [query.sortBy]: query.sortOrder === "asc" ? 1 : -1 };
  const [payments, total, summary] = await Promise.all([
    PaymentTransactionModel.find(filter).sort(sort).skip(skip).limit(query.limit),
    PaymentTransactionModel.countDocuments(filter),
    getListSummary(filter)
  ]);
  return { payments, pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) }, summary };
};

export const getPaymentTransactionById = (id: string) => getPaymentOrThrow(id);
export const getPaymentsByOrder = async (orderId: string) => ({ payments: await PaymentTransactionModel.find({ orderId }).sort({ createdAt: -1 }) });
export const getPaymentsByInvoice = async (invoiceId: string) => ({ payments: await PaymentTransactionModel.find({ invoiceId }).sort({ createdAt: -1 }) });

export const getPaymentHistory = async (id: string, query: PaymentHistoryQuery) => {
  await getPaymentOrThrow(id);
  const skip = (query.page - 1) * query.limit;
  const [history, total] = await Promise.all([
    PaymentHistoryModel.find({ payment: id }).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    PaymentHistoryModel.countDocuments({ payment: id })
  ]);

  return {
    history,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  };
};

export const updatePaymentTransaction = async (id: string, input: UpdatePaymentInput, userId: string) => {
  const currentPayment = await getPaymentOrThrow(id);
  const oldPayment = snapshotPayment(currentPayment);
  const payment = await PaymentTransactionModel.findByIdAndUpdate(id, { ...input, updatedBy: userId }, { new: true, runValidators: true });
  if (!payment) throw new ApiError(404, "Payment transaction not found");
  await createPaymentHistory({ oldPayment, newPayment: snapshotPayment(payment), actionType: "update", performedBy: userId });
  return payment;
};

export const updatePaymentStatus = async (id: string, input: UpdatePaymentStatusInput, userId: string) => {
  const payment = await getPaymentOrThrow(id);
  const oldPayment = snapshotPayment(payment);
  assertStatusTransitionAllowed(payment.paymentStatus, input.paymentStatus, input.force);
  if (input.paymentStatus === "partially_refunded" && payment.refundedAmount <= 0) {
    throw new ApiError(400, "A partial refund amount must be recorded before setting partially_refunded status");
  }
  if (input.paymentStatus === "refunded" && payment.refundedAmount < payment.amount) {
    payment.refundedAmount = payment.amount;
  }
  payment.paymentStatus = input.paymentStatus;
  if (["paid", "verified"].includes(input.paymentStatus)) {
    payment.verifiedAt = payment.verifiedAt ?? new Date();
    payment.set({ verifiedBy: userId });
  }
  if (input.paymentStatus === "failed") payment.failedAt = payment.failedAt ?? new Date();
  payment.set({ updatedBy: userId });
  await payment.save();
  const history = await createPaymentHistory({ oldPayment, newPayment: snapshotPayment(payment), actionType: "status_change", reason: input.reason, note: input.note, performedBy: userId });
  await syncLinkedPaymentStatus(payment, userId);
  return { payment, history };
};

export const markPaymentAsPaid = async (id: string, input: MarkPaymentPaidInput, userId: string) => {
  const payment = await getPaymentOrThrow(id);
  const oldPayment = snapshotPayment(payment);
  assertStatusTransitionAllowed(payment.paymentStatus, "paid");
  payment.paymentStatus = "paid";
  payment.verifiedAt = new Date();
  payment.set({ verifiedBy: userId });
  payment.paymentReference = input.paymentReference || payment.paymentReference;
  payment.set({ updatedBy: userId });
  await payment.save();
  const history = await createPaymentHistory({ oldPayment, newPayment: snapshotPayment(payment), actionType: "mark_paid", note: input.note, performedBy: userId });
  await syncLinkedPaymentStatus(payment, userId);
  return { payment, history };
};

export const markPaymentAsFailed = async (id: string, input: MarkPaymentFailedInput, userId: string) => {
  const payment = await getPaymentOrThrow(id);
  const oldPayment = snapshotPayment(payment);
  assertStatusTransitionAllowed(payment.paymentStatus, "failed");
  payment.paymentStatus = "failed";
  payment.failureReason = input.failureReason;
  payment.failedAt = new Date();
  payment.set({ updatedBy: userId });
  await payment.save();
  const history = await createPaymentHistory({ oldPayment, newPayment: snapshotPayment(payment), actionType: "mark_failed", reason: input.failureReason, note: input.note, performedBy: userId });
  await syncLinkedPaymentStatus(payment, userId);
  return { payment, history };
};

export const markPaymentAsRefunded = async (id: string, input: MarkPaymentRefundedInput, userId: string) => {
  const payment = await getPaymentOrThrow(id);
  const refundAmount = roundMoney(input.refundedAmount);
  const newRefundedAmount = roundMoney(payment.refundedAmount + refundAmount);
  if (newRefundedAmount > payment.amount) throw new ApiError(400, "Refunded amount cannot exceed payment amount");
  const nextStatus = newRefundedAmount === payment.amount ? "refunded" : "partially_refunded";
  assertStatusTransitionAllowed(payment.paymentStatus, nextStatus);
  const oldPayment = snapshotPayment(payment);
  payment.refundedAmount = newRefundedAmount;
  payment.paymentStatus = nextStatus;
  payment.refundReference = input.refundReference || payment.refundReference;
  payment.refundedAt = new Date();
  payment.set({ refundedBy: userId, updatedBy: userId });
  await payment.save();
  const history = await createPaymentHistory({ oldPayment, newPayment: snapshotPayment(payment), actionType: "mark_refunded", note: input.note, performedBy: userId });
  await syncLinkedPaymentStatus(payment, userId);
  return { payment, history };
};

export const getPaymentSummary = async (query: PaymentSummaryQuery) => {
  const filter: FilterQuery<PaymentTransaction> = {};
  if (query.dateFrom || query.dateTo) filter.transactionDate = { ...(query.dateFrom ? { $gte: query.dateFrom } : {}), ...(query.dateTo ? { $lte: query.dateTo } : {}) };
  const [summary, recentPayments] = await Promise.all([getListSummary(filter), PaymentTransactionModel.find(filter).sort({ createdAt: -1 }).limit(10)]);
  return {
    summary: {
      totalPayments: summary.total,
      pendingPayments: summary.pending,
      paidPayments: summary.paid,
      failedPayments: summary.failed,
      refundedPayments: summary.refunded,
      totalAmount: summary.totalAmount,
      totalRefunded: summary.totalRefunded
    },
    recentPayments
  };
};

export const deletePaymentTransaction = async (id: string, query: DeletePaymentQuery, userId: string) => {
  const payment = await getPaymentOrThrow(id);
  if (!query.force && ["paid", "verified", "refunded", "partially_refunded"].includes(payment.paymentStatus)) {
    throw new ApiError(400, "Paid or refunded payment cannot be deleted");
  }
  const oldPayment = snapshotPayment(payment);
  await createPaymentHistory({ oldPayment, newPayment: snapshotPayment(payment), actionType: "delete", performedBy: userId });
  await PaymentTransactionModel.findByIdAndDelete(id);
};
