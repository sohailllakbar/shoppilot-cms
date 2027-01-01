import { say } from "@shoppilot/shared";
import type { ReturnRequest } from "./types";

type Parts = Pick<ReturnRequest, "requestStatus" | "refundStatus" | "returnStatus" | "approvedRefundAmount">;

/** What the owner does next. "finish" is the last step when no money goes back, for example for an exchange. */
export type ReturnStep = "answer" | "arrive" | "money" | "finish";

/** The one thing to do now, or null when nothing is left. */
export const returnStep = ({ requestStatus, refundStatus, returnStatus, approvedRefundAmount }: Parts): ReturnStep | null => {
  if (requestStatus === "pending" || requestStatus === "under_review") return "answer";
  if (requestStatus !== "approved" && requestStatus !== "item_received" && requestStatus !== "refund_processing") return null;
  if (requestStatus === "approved" && (returnStatus === "pending" || returnStatus === "awaiting_item")) return "arrive";
  return refundStatus === "not_required" || approvedRefundAmount <= 0 ? "finish" : "money";
};

const stepText: Record<ReturnStep, { text: string; tone: string }> = {
  answer: { text: "Waits for your answer", tone: "text-amber-300" },
  arrive: { text: "On its way back to you", tone: "text-sky-300" },
  money: { text: "Give the money back", tone: "text-amber-300" },
  finish: { text: "Nearly finished", tone: "text-sky-300" }
};

const endText: Partial<Record<ReturnRequest["requestStatus"], { text: string; tone: string }>> = {
  refunded: { text: "Money given back", tone: "text-emerald-300" },
  completed: { text: "Finished", tone: "text-emerald-300" },
  rejected: { text: "You said no", tone: "text-zinc-400" },
  cancelled: { text: "Taken back by the customer", tone: "text-zinc-400" }
};

/** Where the request is, in words that say what is left to do. */
export const returnState = (request: Parts) => {
  const step = returnStep(request);
  return step ? stepText[step] : endText[request.requestStatus] ?? { text: "Closed", tone: "text-zinc-400" };
};

const wishes: Record<string, string> = {
  return: "Wants to send it back",
  refund: "Wants the money back",
  exchange: "Wants another one instead",
  get cancellation_refund() { return say("Cancelled, and wants the money back"); },
  damaged_item: "Got something damaged",
  wrong_item: "Got the wrong thing",
  missing_item: "Something was missing",
  partial_refund: "Wants part of the money back"
};

const reasons: Record<string, string> = {
  damaged_product: "It is damaged",
  wrong_product: "It is the wrong product",
  missing_product: "Something is missing",
  product_not_as_described: "It is not like the photos or the text",
  size_issue: "It does not fit",
  quality_issue: "The quality is not good enough",
  changed_mind: "They changed their mind",
  duplicate_order: "They ordered it twice",
  late_delivery: "It came too late",
  payment_issue: "Something went wrong with the payment",
  get order_cancelled() { return say("The order was cancelled"); }
};

export const wishText = (type: string) => wishes[type] ?? "Wants something else";
export const reasonText = (reason: string) => reasons[reason] ?? "Another reason";

/** How the money goes back. The words for `refundMethod`. */
export const refundWays: Array<[value: string, label: string]> = [
  ["original_payment_method", "The way they paid"],
  ["cash", "Cash"],
  ["bank_transfer", "Bank transfer"],
  ["wallet", "Mobile wallet"],
  ["store_credit", "Credit for your store, as a gift card"],
  ["other", "Another way"]
];
