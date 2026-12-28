import type { Invoice } from "./types";

/** Nobody pays this one any more. */
export const isGone = ({ invoiceStatus }: Pick<Invoice, "invoiceStatus">) => invoiceStatus === "cancelled" || invoiceStatus === "void" || invoiceStatus === "refunded";

export const invoiceState = (invoice: Pick<Invoice, "invoiceStatus" | "paymentStatus" | "amountPaid">): { text: string; tone: string } => {
  if (invoice.invoiceStatus === "refunded") return { text: "Money given back", tone: "text-violet-300" };
  if (isGone(invoice)) return { text: "Cancelled", tone: "text-zinc-400" };
  if (invoice.paymentStatus === "paid") return { text: "Paid", tone: "text-emerald-300" };
  return invoice.amountPaid > 0 ? { text: "Partly paid", tone: "text-amber-300" } : { text: "Not paid yet", tone: "text-amber-300" };
};
