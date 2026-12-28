import type { Request, RequestHandler } from "express";
import { changeGiftCard, createGiftCard, emailGiftCard, getGiftCard, listGiftCards, lookAtGiftCard, updateGiftCard } from "../services/giftCard.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import { tierCan } from "../utils/permissions.js";
import type { ListGiftCardsQuery } from "../validations/giftCard.validation.js";

const answer = (work: (req: Request) => Promise<unknown>, message: string, status = 200): RequestHandler => async (req, res, next) => {
  try {
    sendSuccess(res, status, message, await work(req));
  } catch (error) {
    next(error);
  }
};

const idOf = (req: Request) => req.params.id ?? "";
const userIdOf = (req: Request) => {
  if (!req.authUser?.userId) throw new ApiError(401, "Authentication required");
  return req.authUser.userId;
};

export const lookAtGiftCardController = answer(async (req) => ({ card: await lookAtGiftCard(req.body.code) }), "Gift card fetched successfully");
export const listGiftCardsController = answer((req) => listGiftCards(req.query as unknown as ListGiftCardsQuery), "Gift cards fetched successfully");
export const createGiftCardController = answer((req) => createGiftCard(req.body, userIdOf(req)), "Gift card created successfully", 201);
/** Somebody who may only look does not see the code, because the code is the money. */
export const getGiftCardController = answer(async (req) => ({ card: await getGiftCard(idOf(req), tierCan(req.authUser?.staffTier ?? null, "marketing", "manage")) }), "Gift card fetched successfully");
export const updateGiftCardController = answer(async (req) => ({ card: await updateGiftCard(idOf(req), req.body) }), "Gift card updated successfully");
export const changeGiftCardController = answer(async (req) => ({ card: await changeGiftCard(idOf(req), req.body, userIdOf(req)) }), "Balance changed successfully");
export const emailGiftCardController = answer(async (req) => ({ isEmailed: await emailGiftCard(idOf(req)) }), "Gift card email handled successfully");
