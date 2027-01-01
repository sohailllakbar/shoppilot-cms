import { say } from "@shoppilot/shared";
import type { Invoice } from "./types";

/** Nobody pays this one any more. */
export const isGone = ({ invoiceStatus }: Pick<Invoice, "invoiceStatus">) => invoiceStatus === "cancelled" || invoiceStatus === "void" || invoiceStatus === "refunded";

export const invoiceState = (invoice: Pick<Invoice, "invoiceStatus" | "paymentStatus" | "amountPaid">): { text: string; tone: string } => {
  if (invoice.invoiceStatus === "refunded") return { text: "Money given back", tone: "text-violet-300" };
  if (isGone(invoice)) return { text: say("Cancelled"), tone: "text-zinc-400" };
  if (invoice.paymentStatus === "paid") return { text: "Paid", tone: "text-emerald-300" };
  return invoice.amountPaid > 0 ? { text: "Partly paid", tone: "text-amber-300" } : { text: "Not paid yet", tone: "text-amber-300" };
};

type Charge = { label: string; amount: number; included?: boolean };

/** Tax, fees and gift wrapping, one line each. Older invoices only know how much it was. */
export const chargesOf = ({ taxBreakdown, taxAmount }: { taxBreakdown?: unknown[]; taxAmount: number }): Array<{ label: string; amount: number }> => {
  const lines = (taxBreakdown ?? []) as Charge[];
  if (lines.length) return lines.map(({ label, amount, included }) => ({ label: included ? `Includes ${label}` : label, amount }));
  return taxAmount > 0 ? [{ label: "Tax", amount: taxAmount }] : [];
};
