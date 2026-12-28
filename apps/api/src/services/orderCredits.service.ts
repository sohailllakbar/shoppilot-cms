import type { ClientSession, HydratedDocument, Types } from "mongoose";
import { GiftCardModel } from "../models/giftCard.model.js";
import { OrderModel, type Order } from "../models/order.model.js";
import type { ReturnRequest } from "../models/returnRequest.model.js";
import { ApiError } from "../utils/api-error.js";
import { roundMoney } from "../utils/money.js";
import { cardsInUse, cardsOfCancelled, creditMoney, type CreditLine } from "../utils/order-credits.js";
import { giftCardState, moveMoney, nameOfStaff, writeGiftCard, type PlannedCredit } from "./giftCard.service.js";

// What an order does with gift cards: pays with them, gives the money back when it is cancelled, and
// takes it again when it goes on after all. Always in the same transaction as the order itself.

const toLine = ({ card, end, isPresent }: Pick<CreditLine, "card" | "end" | "isPresent">, amount: number, why: CreditLine["why"]) => ({ card, end, amount: roundMoney(amount), why, isPresent: Boolean(isPresent), at: new Date() });

/** What a new order says about its cards. */
export const creditsOfNewOrder = (credits: PlannedCredit[], toPay: number) => {
  const used = credits.filter(({ amount }) => amount > 0);
  if (!used.length) return {};
  return { credits: used.map((credit) => toLine(credit, credit.amount, "paid")), paidSoFar: roundMoney(used.reduce((sum, { amount }) => sum + amount, 0)), ...(toPay > 0 ? {} : { paymentStatus: "paid" as const }) };
};

export const takeCredits = async (order: Types.ObjectId, credits: PlannedCredit[], session: ClientSession) => {
  for (const { card, amount } of credits) if (amount > 0) await moveMoney(card, -amount, { kind: "used", order }, session);
};

/** The caller saves the order. Answers how much went back to cards. */
export const giveCreditsBack = async (order: HydratedDocument<Order>, session: ClientSession) => {
  let all = 0;
  for (const used of cardsInUse(order)) {
    await moveMoney(used.card, used.amount, { kind: "back", order: order._id }, session);
    order.credits.push(toLine(used, -used.amount, "cancelled"));
    all = roundMoney(all + used.amount);
  }
  if (!all) return 0;
  order.paidSoFar = Math.max(0, roundMoney((order.paidSoFar ?? 0) - all));
  // Money that was paid as well still has to go back, and the order says so.
  if (order.paymentStatus === "paid") order.paymentStatus = order.paidSoFar > 0 ? "unpaid" : "refunded";
  return all;
};

/** A cancelled order that goes on uses its cards again, as far as something is still on them. The rest is to be paid. */
export const takeCreditsAgain = async (order: HydratedDocument<Order>, session: ClientSession) => {
  const before = cardsOfCancelled(order);
  if (!before.length) return;
  let all = 0;
  for (const { card, end, amount, isPresent } of before) {
    const found = await GiftCardModel.findById(card).session(session).lean();
    const again = found && giftCardState(found) === "open" ? Math.min(found.left, amount) : 0;
    if (!again) continue;
    await moveMoney(card, -again, { kind: "used", order: order._id }, session);
    order.credits.push(toLine({ card, end, isPresent }, again, "cancelled"));
    all = roundMoney(all + again);
  }
  order.paidSoFar = roundMoney((order.paidSoFar ?? 0) + all);
  order.paymentStatus = order.paidSoFar >= order.totalAmount ? "paid" : "unpaid";
};

/** What was paid with a card goes back to a card, so a gift card never turns into money. */
export const assertPaidInMoney = async (orderId: Types.ObjectId, amount: number, session: ClientSession) => {
  const order = await OrderModel.findById(orderId).select("totalAmount refundedAmount credits").session(session).lean();
  const { paid, returned } = order ? creditMoney(order) : { paid: 0, returned: 0 };
  if (!order || !paid) return;
  const most = Math.max(0, roundMoney(order.totalAmount - paid - ((order.refundedAmount ?? 0) - returned)));
  if (amount > most) throw new ApiError(409, most ? `Only ${most} of this order was paid in money. Please give the rest back as credit.` : "This order was paid with a gift card. Please give it back as credit.");
};

/**
 * Credit instead of money. What was paid with a gift card goes back to that card, everything else to
 * a card for this return. Answers which cards the customer has now, with what came on each.
 */
export const giveAsCredit = async (request: HydratedDocument<ReturnRequest>, amount: number, userId: string, session: ClientSession) => {
  const by = await nameOfStaff(userId);
  const note = request.requestNumber;
  const order = request.orderId ? await OrderModel.findById(request.orderId).session(session) : null;
  const lines: CreditLine[] = [];
  let open = roundMoney(amount);

  for (const used of order ? cardsInUse(order) : []) {
    const part = Math.min(used.amount, open);
    const card = part > 0 ? await GiftCardModel.findById(used.card).session(session).lean() : null;
    if (!card || card.isStopped) continue;
    await moveMoney(used.card, part, { kind: "back", order: order!._id, note, by }, session);
    lines.push(toLine(used, -part, "returned"));
    open = roundMoney(open - part);
  }

  if (open > 0) {
    const mine = await GiftCardModel.findOne({ returnRequest: request._id, isStopped: false }).session(session);
    const card = mine
      ? await moveMoney(mine._id, open, { kind: "back", order: order?._id, note, by }, session)
      : await writeGiftCard({ amount: open, kind: "return", name: request.customerName, phone: request.customerPhone, email: request.customerEmail, returnRequest: request._id, note }, { id: userId, name: by }, session);
    lines.push(toLine({ card: card._id, end: card.end }, -open, "returned"));
  }

  if (order) {
    order.credits.push(...lines);
    await order.save({ session });
  }
  request.creditCard = lines.at(-1)?.card ?? null;
  return lines.map(({ card, amount: moved }) => ({ card, amount: -moved }));
};
