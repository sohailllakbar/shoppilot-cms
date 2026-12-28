import type { Order } from "../orders/types";

/** Somebody who bought here, or has an account. */
export type Customer = {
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
  /** Delivered, and not given back. */
  spent: number;
};

export type CustomerListResponse = {
  customers: Customer[];
  counts: { all: number; again: number; none: number };
  pagination: { page: number; totalPages: number; total: number };
};

export type CustomerResponse = {
  customer: Customer & { notes: string };
  orders: Order[];
  returns: Array<{ _id: string; requestNumber: string; requestType: string; requestStatus: string; createdAt: string }>;
  reviews: Array<{ _id: string; rating: number; title?: string; comment?: string; status: string; createdAt: string }>;
  messages: Array<{ _id: string; subject: string; message: string; status: string; createdAt: string }>;
};
