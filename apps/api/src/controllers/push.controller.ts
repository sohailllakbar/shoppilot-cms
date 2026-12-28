import type { Request, RequestHandler } from "express";
import { changePushDevice, forgetPushDevice, listPushDevices, removePushDevice, savePushDevice, tryPushDevice } from "../services/push.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";

const readUserId = (req: Request) => {
  if (!req.authUser) throw new ApiError(401, "Authentication is required");
  return req.authUser.userId;
};

export const listPushDevicesController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Devices fetched successfully", await listPushDevices(readUserId(req)));
  } catch (error) {
    next(error);
  }
};

export const savePushDeviceController: RequestHandler = async (req, res, next) => {
  try {
    const userId = readUserId(req);
    // The platform owner looks into a shop for a while. Its orders must not ring on their phone ever after.
    if (req.authUser?.impersonatedBy) throw new ApiError(403, "Only the person themself can turn this on");
    sendSuccess(res, 200, "Device saved successfully", { device: await savePushDevice(userId, req.body, req.authUser?.sessionId) });
  } catch (error) {
    next(error);
  }
};

export const changePushDeviceController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Device updated successfully", { device: await changePushDevice(readUserId(req), String(req.params.id), req.body) });
  } catch (error) {
    next(error);
  }
};

export const removePushDeviceController: RequestHandler = async (req, res, next) => {
  try {
    await removePushDevice(readUserId(req), String(req.params.id));
    sendSuccess(res, 200, "Device removed successfully", null);
  } catch (error) {
    next(error);
  }
};

export const forgetPushDeviceController: RequestHandler = async (req, res, next) => {
  try {
    await forgetPushDevice(readUserId(req), req.body.endpoint);
    sendSuccess(res, 200, "This device hears nothing anymore", null);
  } catch (error) {
    next(error);
  }
};

export const tryPushDeviceController: RequestHandler = async (req, res, next) => {
  try {
    await tryPushDevice(readUserId(req), String(req.params.id));
    sendSuccess(res, 200, "News sent successfully", null);
  } catch (error) {
    next(error);
  }
};
