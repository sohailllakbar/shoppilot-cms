import type { Order } from "../orders/types";
import type { ReturnRequest } from "../returns/types";

/** Somebody who bought here, or has an account. */
export type Customer = {
  /** The email, or the digits of the phone for somebody who never gave one. */
  key: string;
  /** Empty when nobody asked for it. */
  email: string;
  name: string;
  phone: string;
  tags: string[];
  hasAccount: boolean;
  isBlocked: boolean;
  joinedAt: string | null;
  lastOrderAt: string | null;
  /** Without cancelled ones. */
  orders: number;
  /** Not delivered yet. */
  open: number;
  cancelled: number;
  /** Parcels nobody took. They are cancelled ones too. */
  cameBack?: number;
  /** Delivered, and not given back. */
  spent: number;
};

export type CustomerListResponse = {
  customers: Customer[];
  counts: { all: number; again: number; none: number };
  pagination: { page: number; totalPages: number; total: number };
};

export type CustomerResponse = {
  customer: Customer & { notes: string; /** They said no to messages that they did not ask for. */ noMessages?: boolean };
  orders: Order[];
  returns: Array<Pick<ReturnRequest, "_id" | "requestNumber" | "requestType" | "requestStatus" | "refundStatus" | "returnStatus" | "approvedRefundAmount" | "createdAt">>;
  reviews: Array<{ _id: string; rating: number; title?: string; comment?: string; status: string; createdAt: string }>;
  messages: Array<{ _id: string; subject: string; message: string; status: string; createdAt: string }>;
};
