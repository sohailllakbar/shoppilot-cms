import type { Types } from "mongoose";
import { roundMoney } from "./money.js";

// Gift cards and credit are a way to pay, not a discount: the order costs the same, and its tax too.
// Every line says what moved between the order and a card. Together they are what the cards still pay for.

/** "paid" goes from the card to the order. "cancelled" goes back, or once more to the order when it is opened again. "returned" is money given back as credit. */
export const creditReasons = ["paid", "cancelled", "returned"] as const;
export type CreditLine = { card: Types.ObjectId; end: string; /** Below zero when it left the order. */ amount: number; why: (typeof creditReasons)[number]; /** Nobody paid for the card. */ isPresent?: boolean | null };
type WithCredits = { credits?: CreditLine[] | null };

const sum = (lines: CreditLine[]) => roundMoney(lines.reduce((all, { amount }) => all + amount, 0));

export const creditMoney = ({ credits }: WithCredits) => {
  const lines = credits ?? [];
  return {
    /** Paid by cards, whatever was given back later. */
    paid: sum(lines.filter(({ why }) => why !== "returned")),
    /** Given back as credit instead of money. */
    returned: Math.max(0, -sum(lines.filter(({ why }) => why === "returned"))),
    /** The part of cards that the shop gave away. */
    presents: Math.max(0, sum(lines.filter(({ isPresent }) => isPresent)))
  };
};

/** The cards that still pay for a part of the order, with how much. */
export const cardsInUse = ({ credits }: WithCredits) => {
  const cards = new Map<string, CreditLine>();
  for (const line of credits ?? []) {
    const before = cards.get(String(line.card));
    cards.set(String(line.card), { card: line.card, end: line.end, why: "paid", isPresent: Boolean(line.isPresent), amount: roundMoney((before?.amount ?? 0) + line.amount) });
  }
  return [...cards.values()].filter(({ amount }) => amount > 0);
};

/** What went back to cards because the order was cancelled, and is not used again. */
export const cardsOfCancelled = ({ credits }: WithCredits) => {
  // Field by field: a line that comes from the database loses everything when it is spread.
  const back = (credits ?? []).filter(({ why }) => why === "cancelled").map(({ card, end, amount, why, isPresent }): CreditLine => ({ card, end, amount: -amount, why, isPresent }));
  return cardsInUse({ credits: back });
};
