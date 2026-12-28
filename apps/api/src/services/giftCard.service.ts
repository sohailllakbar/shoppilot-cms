import mongoose, { type ClientSession, type HydratedDocument, type QueryFilter, type Types } from "mongoose";
import { GiftCardModel, type GiftCard, type giftCardKinds, type giftCardMoves } from "../models/giftCard.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { UserModel } from "../models/user.model.js";
import { ApiError } from "../utils/api-error.js";
import { endOfCode, makeGiftCode, readGiftCode } from "../utils/gift-code.js";
import { logger } from "../utils/logger.js";
import { roundMoney } from "../utils/money.js";
import type { CreditLine } from "../utils/order-credits.js";
import { phonePattern } from "../utils/phone-search.js";
import { escapeRegex } from "../utils/search.js";
import { resolveScheduleBoundary } from "../utils/timezone.js";
import type { ChangeGiftCardInput, CreateGiftCardInput, ListGiftCardsQuery, UpdateGiftCardInput } from "../validations/giftCard.validation.js";
import { sendGiftCard } from "./orderEmail.service.js";
import { createPaymentTransaction } from "./payment.service.js";
import { getStoreSettings, getStoreTimeZone } from "./settings.service.js";

// Gift cards and credit. Every number on a card moves in one place, `moveMoney`, always inside a
// transaction and together with a line that says why. Two orders at the same moment read the same
// card, and the database lets only one of them write it: the other one starts again with what is left.

type Kind = (typeof giftCardKinds)[number];
type Move = { kind: (typeof giftCardMoves)[number]; order?: Types.ObjectId | null; note?: string; by?: string };
type State = "open" | "empty" | "expired" | "stopped";

export const giftCardState = ({ isStopped, left, validUntil }: Pick<GiftCard, "isStopped" | "left" | "validUntil">, now = new Date()): State =>
  isStopped ? "stopped" : left <= 0 ? "empty" : validUntil && validUntil < now ? "expired" : "open";

const refusals: Record<Exclude<State, "open">, string> = {
  empty: "There is nothing left on this gift card.",
  expired: "This gift card has ended. Please contact the store.",
  stopped: "This gift card cannot be used any more. Please contact the store."
};
const unknownCard = "We do not know this gift card. Please check the code.";

/** Money that goes back to a card that has ended meanwhile would be lost, so the card gets some more time. */
const graceDays = 30;

export const runTogether = async <T>(work: (session: ClientSession) => Promise<T>): Promise<T> => {
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(() => work(session));
  } finally {
    await session.endSession();
  }
};

/** The only place where a balance changes. */
export const moveMoney = async (card: Types.ObjectId | string, amount: number, { kind, order, note = "", by = "" }: Move, session: ClientSession) => {
  const found = await GiftCardModel.findById(card).session(session);
  if (!found) throw new ApiError(404, "This gift card is no longer there");
  const left = roundMoney(found.left + amount);
  if (left < 0) throw new ApiError(409, "There is not that much left on this gift card. Please look at the new total.");
  found.left = left;
  found.moves.push({ at: new Date(), kind, amount: roundMoney(amount), ...(order ? { order } : {}), note, by });
  if (kind === "back" && found.validUntil && found.validUntil < new Date()) found.validUntil = new Date(Date.now() + graceDays * 24 * 60 * 60 * 1000);
  await found.save({ session });
  return found;
};

export type PlannedCredit = Pick<CreditLine, "card" | "end" | "amount"> & { code: string; left: number; isPresent: boolean };

/** How much each card pays of this total, in the order they were typed. Nothing is taken yet. */
export const planCredits = async (codes: string[], total: number, session?: ClientSession): Promise<PlannedCredit[]> => {
  const cards = await GiftCardModel.find({ code: { $in: codes } }).select("+code").session(session ?? null).lean();
  let open = total;
  return codes.map((code) => {
    const card = cards.find((each) => each.code === code);
    if (!card) throw new ApiError(404, unknownCard);
    const state = giftCardState(card);
    if (state !== "open") throw new ApiError(400, refusals[state]);
    const amount = roundMoney(Math.min(card.left, open));
    open = roundMoney(open - amount);
    return { card: card._id, code, end: card.end, left: card.left, amount, isPresent: card.kind === "present" };
  });
};

type NewCard = { amount: number; kind: Kind; name?: string; phone?: string; email?: string; message?: string; validUntil?: Date | null; returnRequest?: Types.ObjectId; note?: string };

/** The code is new for sure: the database refuses a second one, and there are far more codes than cards. */
export const writeGiftCard = async ({ amount, note = "", ...card }: NewCard, by: { id: string; name: string }, session: ClientSession) => {
  const code = makeGiftCode();
  const [made] = await GiftCardModel.create([{ ...card, code, end: endOfCode(code), amount, left: amount, moves: [{ at: new Date(), kind: "start", amount, note, by: by.name }], createdBy: by.id }], { session });
  return made!;
};

/** From now on the store says at the checkout that it takes gift cards. */
export const showGiftCards = async () => {
  if (!(await getStoreSettings())?.hasGiftCards) await SettingsModel.updateOne({}, { hasGiftCards: true });
};

export const nameOfStaff = async (userId: string) => (await UserModel.findById(userId).select("name").lean())?.name ?? "";

const endOfDay = async (day: Date | null | undefined) => (day ? resolveScheduleBoundary(day, "end", await getStoreTimeZone()) : null);

const paidWith = { cash: { paymentMethod: "cash", paymentProvider: "manual" }, bank_transfer: { paymentMethod: "bank_transfer", paymentProvider: "bank" }, card: { paymentMethod: "card", paymentProvider: "manual" } } as const;

export const createGiftCard = async ({ paidBy, sendEmail, validUntil, ...input }: CreateGiftCardInput, userId: string) => {
  const by = { id: userId, name: await nameOfStaff(userId) };
  const amount = roundMoney(input.amount);
  const until = await endOfDay(validUntil);
  if (until && until < new Date()) throw new ApiError(400, "The last day is over already");
  const card = await runTogether((session) => writeGiftCard({ ...input, amount, validUntil: until }, by, session));
  await showGiftCards();

  if (input.kind === "sold" && paidBy) {
    try {
      const name = input.name?.trim() ?? "";
      await createPaymentTransaction(
        { transactionPrefix: "PAY", customerName: name.length < 2 ? "Gift card" : name, customerEmail: input.email ?? "", customerPhone: input.phone ?? "", amount, currency: (await getStoreSettings())?.currency ?? "PKR", ...paidWith[paidBy], paymentStatus: "paid", paymentReference: "", gatewayTransactionId: "", refundedAmount: 0, refundReference: "", notes: `Gift card …${card.end}`, internalNotes: "", metadata: { source: "gift_card", giftCard: String(card._id) } },
        userId
      );
    } catch (error) {
      // The card is there and right. The money can still be written down under Payments.
      logger.error("Failed to record the money for a gift card", { error: error instanceof Error ? error.message : String(error), giftCard: String(card._id) });
    }
  }
  return { card: await getGiftCard(String(card._id), true), isEmailed: sendEmail ? await emailGiftCard(String(card._id)) : false };
};

const openFilter = (): QueryFilter<GiftCard> => ({ isStopped: false, left: { $gt: 0 }, $or: [{ validUntil: null }, { validUntil: { $gte: new Date() } }] });

export const listGiftCards = async ({ page, limit, search, show }: ListGiftCardsQuery) => {
  const code = readGiftCode(search);
  const words = new RegExp(escapeRegex(search), "i");
  const phone = phonePattern(search);
  const filter: QueryFilter<GiftCard> = {
    $and: [
      show === "open" ? openFilter() : show === "over" ? { $nor: [openFilter()] } : {},
      !search ? {} : code ? { code } : { $or: [{ end: words }, { name: words }, { email: words }, ...(phone ? [{ phone }] : [])] }
    ]
  };
  const [cards, total, all, [open]] = await Promise.all([
    GiftCardModel.find(filter).select("-moves").sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    GiftCardModel.countDocuments(filter),
    GiftCardModel.countDocuments(),
    GiftCardModel.aggregate<{ count: number; worth: number }>([{ $match: openFilter() }, { $group: { _id: null, count: { $sum: 1 }, worth: { $sum: "$left" } } }])
  ]);
  return {
    cards: cards.map((card) => ({ ...card, state: giftCardState(card) })),
    /** What shoppers can still spend, and the shop still owes. */
    open: { count: open?.count ?? 0, worth: roundMoney(open?.worth ?? 0) },
    counts: { open: open?.count ?? 0, over: all - (open?.count ?? 0), all },
    pagination: { page, limit, total, totalPages: Math.max(Math.ceil(total / limit), 1) }
  };
};

/** The code only for somebody who may also make one. */
export const getGiftCard = async (id: string, withCode: boolean) => {
  const card = await GiftCardModel.findById(id).select(withCode ? "+code" : "").lean();
  if (!card) throw new ApiError(404, "This gift card is not there");
  return { ...card, state: giftCardState(card) };
};

export const updateGiftCard = async (id: string, { validUntil, ...input }: UpdateGiftCardInput) => {
  const changes = { ...input, ...(validUntil === undefined ? {} : { validUntil: await endOfDay(validUntil) }) };
  const saved = await GiftCardModel.updateOne({ _id: id }, changes, { runValidators: true });
  if (!saved.matchedCount) throw new ApiError(404, "This gift card is not there");
  return getGiftCard(id, true);
};

export const changeGiftCard = async (id: string, { amount, note }: ChangeGiftCardInput, userId: string) => {
  const by = await nameOfStaff(userId);
  await runTogether((session) => moveMoney(id, roundMoney(amount), { kind: amount > 0 ? "more" : "less", note, by }, session));
  return getGiftCard(id, true);
};

export const emailGiftCard = async (id: string) => {
  const card = await GiftCardModel.findById(id).select("+code").lean();
  if (!card) throw new ApiError(404, "This gift card is not there");
  if (!card.email) throw new ApiError(400, "Please write an email address first");
  return sendGiftCard(card);
};

/** For the person who has the card. The code is the key, so whoever knows it may see what is on it. */
export const lookAtGiftCard = async (typed: string) => {
  const code = readGiftCode(typed);
  const card = code ? await GiftCardModel.findOne({ code }).lean() : null;
  if (!card || !code) throw new ApiError(404, unknownCard);
  return { code, state: giftCardState(card), kind: card.kind, amount: card.amount, left: card.left, name: card.name, message: card.message, validUntil: card.validUntil };
};

export type GiftCardDocument = HydratedDocument<GiftCard>;
