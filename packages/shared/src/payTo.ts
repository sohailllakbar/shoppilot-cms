/** One account a shopper can send money to: a bank, or a mobile wallet such as Easypaisa. */
export type PayToAccount = { kind: "bank" | "wallet"; name: string; title: string; number: string };

/** What a shopper wrote about their transfer, until the shop has looked for the money. */
export type SaysPaid = { amount: number; reference: string; payTo: string; state: "waiting" | "notFound" };

type Payable = { status: string; paymentStatus: string; paymentMethod: string; totalAmount: number; paidSoFar?: number; askedInAdvance?: number };

/** What the shopper should send now: a part in advance if the shop has asked for one, or the whole order. */
export const toSendNow = ({ status, paymentStatus, paymentMethod, totalAmount, paidSoFar = 0, askedInAdvance = 0 }: Payable) => {
  if (status === "cancelled" || !["unpaid", "failed"].includes(paymentStatus)) return 0;
  const left = Math.max(0, Math.round((totalAmount - paidSoFar) * 100) / 100);
  if (paymentMethod === "bank_transfer") return askedInAdvance > paidSoFar ? Math.min(left, askedInAdvance - paidSoFar) : left;
  // Once the parcel is on its way, the courier collects everything.
  return ["pending", "confirmed", "processing"].includes(status) ? Math.min(left, Math.max(0, askedInAdvance - paidSoFar)) : 0;
};

/** "Easypaisa", "Bank transfer, Easypaisa or JazzCash". */
export const orWords = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`);

/** How somebody can send money here: "Bank transfer" for all banks, and every wallet by its name. */
export const transferNames = (accounts: PayToAccount[] = []) => [
  ...(!accounts.length || accounts.some(({ kind }) => kind === "bank") ? ["Bank transfer"] : []),
  ...new Set(accounts.flatMap(({ kind, name }) => (kind === "wallet" ? [name] : [])))
];
