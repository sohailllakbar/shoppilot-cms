import type { Request, RequestHandler } from "express";
import {
  calculateShippingFee,
  checkDeliveryAvailability,
  createShippingZone,
  deleteShippingZone,
  getShippingZoneByCity,
  getShippingZoneById,
  listActiveShippingZones,
  listShippingZones,
  quoteShipping,
  updateShippingZone,
  updateShippingZoneStatus
} from "../services/shipping.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type { ActiveShippingZonesQuery, ListShippingZonesQuery } from "../validations/shipping.validation.js";

const readAuthUserId = (req: Request) => {
  if (!req.authUser) throw new ApiError(401, "Authentication required");
  return req.authUser.userId;
};

export const createShippingZoneController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 201, "Shipping zone created successfully", { zone: await createShippingZone(req.body, readAuthUserId(req)) });
  } catch (error) { next(error); }
};

export const listShippingZonesController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Shipping zones fetched successfully", await listShippingZones(req.query as unknown as ListShippingZonesQuery));
  } catch (error) { next(error); }
};

export const listActiveShippingZonesController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Active shipping zones fetched successfully", await listActiveShippingZones(req.query as unknown as ActiveShippingZonesQuery));
  } catch (error) { next(error); }
};

export const quoteShippingController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Delivery fee calculated successfully", { quote: await quoteShipping(req.body) });
  } catch (error) { next(error); }
};

export const getShippingZoneByIdController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Shipping zone fetched successfully", { zone: await getShippingZoneById(req.params.id ?? "") });
  } catch (error) { next(error); }
};

export const updateShippingZoneController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Shipping zone updated successfully", { zone: await updateShippingZone(req.params.id ?? "", req.body, readAuthUserId(req)) });
  } catch (error) { next(error); }
};

export const updateShippingZoneStatusController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Shipping zone status updated successfully", { zone: await updateShippingZoneStatus(req.params.id ?? "", req.body.isActive, readAuthUserId(req)) });
  } catch (error) { next(error); }
};

export const deleteShippingZoneController: RequestHandler = async (req, res, next) => {
  try {
    await deleteShippingZone(req.params.id ?? "");
    sendSuccess(res, 200, "Shipping zone deleted successfully");
  } catch (error) { next(error); }
};

export const checkDeliveryAvailabilityController: RequestHandler = async (req, res, next) => {
  try {
    const result = await checkDeliveryAvailability(req.body);
    sendSuccess(res, 200, result.available ? "Delivery is available for this location" : "Delivery is not available for this location", result);
  } catch (error) { next(error); }
};

export const calculateShippingFeeController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Shipping fee calculated successfully", await calculateShippingFee(req.body));
  } catch (error) { next(error); }
};

export const getShippingZoneByCityController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Shipping zone fetched successfully", { zone: await getShippingZoneByCity(req.params.city ?? "") });
  } catch (error) { next(error); }
};
