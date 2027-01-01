import { say } from "@shoppilot/shared";
import type { PaymentTransaction } from "./types";

/** Is the money there? */
export const paymentState: Record<PaymentTransaction["paymentStatus"], { text: string; tone: string }> = {
  pending: { text: "Not here yet", tone: "text-amber-300" },
  authorized: { text: "Promised by the bank", tone: "text-amber-300" },
  paid: { text: "Received", tone: "text-emerald-300" },
  verified: { text: "Received", tone: "text-emerald-300" },
  partially_refunded: { text: "Partly given back", tone: "text-violet-300" },
  refunded: { text: "Given back", tone: "text-violet-300" },
  failed: { text: "Failed", tone: "text-red-300" },
  cancelled: { get text() { return say("Cancelled"); }, tone: "text-zinc-400" }
};

/** The same words on payments and invoices. */
export const methodText: Record<string, string> = {
  cod: "Cash on delivery",
  online: "Online",
  card: "Card",
  bank_transfer: "Bank transfer",
  wallet: "Mobile wallet",
  cash: "Cash",
  other: "Another way"
};
