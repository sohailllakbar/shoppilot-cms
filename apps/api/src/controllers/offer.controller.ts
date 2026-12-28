import type { Request, RequestHandler } from "express";
import { createOffer, deleteOffer, getLiveSets, listOffers, updateOffer } from "../services/offer.service.js";
import { sendSuccess } from "../utils/api-response.js";

// The address was checked before it comes here.
const readId = (req: Request) => req.params.id ?? "";

export const listOffersController: RequestHandler = async (_req, res, next) => {
  try {
    sendSuccess(res, 200, "Offers fetched successfully", { offers: await listOffers() });
  } catch (error) {
    next(error);
  }
};

export const getLiveSetsController: RequestHandler = async (_req, res, next) => {
  try {
    sendSuccess(res, 200, "Sets fetched successfully", { sets: await getLiveSets() });
  } catch (error) {
    next(error);
  }
};

export const createOfferController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 201, "Offer created successfully", { offer: await createOffer(req.body) });
  } catch (error) {
    next(error);
  }
};

export const updateOfferController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Offer updated successfully", { offer: await updateOffer(readId(req), req.body) });
  } catch (error) {
    next(error);
  }
};

export const deleteOfferController: RequestHandler = async (req, res, next) => {
  try {
    await deleteOffer(readId(req));
    sendSuccess(res, 200, "Offer deleted successfully", null);
  } catch (error) {
    next(error);
  }
};
