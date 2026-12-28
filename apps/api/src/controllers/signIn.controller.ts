import type { Request, RequestHandler } from "express";
import { endSession, endSessions, listSessions } from "../services/adminSession.service.js";
import { confirmSecondStep, readSecondStep, renewSpareCodes, startSecondStep, stopSecondStep } from "../services/secondStep.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";

/** Somebody's own sign-in: the devices, and the second step. Never for "View as Admin". */
const readOwn = (req: Request) => {
  if (!req.authUser) throw new ApiError(401, "Authentication required");
  if (req.authUser.impersonatedBy) throw new ApiError(403, "Only the person themself can see and change this");
  return { userId: req.authUser.userId, sessionId: req.authUser.sessionId ?? null };
};

/** One answer, or the error for the handler of errors. */
const answer = (message: string, work: (req: Request) => Promise<unknown>): RequestHandler => async (req, res, next) => {
  try {
    sendSuccess(res, 200, message, (await work(req)) ?? null);
  } catch (error) {
    next(error);
  }
};

export const readSafetyController = answer("Sign-in fetched successfully", async (req) => {
  const { userId, sessionId } = readOwn(req);
  const [secondStep, devices] = await Promise.all([readSecondStep(userId), listSessions(userId, sessionId)]);
  return { secondStep, devices };
});

export const endSessionController = answer("This device is signed out", (req) => endSession(readOwn(req).userId, String(req.params.id)));

export const endOtherSessionsController = answer("All other devices are signed out", (req) => {
  const { userId, sessionId } = readOwn(req);
  return endSessions(userId, sessionId);
});

export const logoutController = answer("You are signed out", async (req) => {
  const { sessionId, userId } = req.authUser ?? {};
  // Twice is fine, and so is a sign-in from before there was a list.
  if (userId && sessionId && !req.authUser?.impersonatedBy) await endSession(userId, sessionId).catch((error: unknown) => {
    if (!(error instanceof ApiError)) throw error;
  });
});

export const startSecondStepController = answer("Now add it to your code app", (req) => startSecondStep(readOwn(req).userId, req.body.password));
export const confirmSecondStepController = answer("The second step is on", (req) => confirmSecondStep(readOwn(req).userId, req.body.code));
export const stopSecondStepController = answer("The second step is off", (req) => stopSecondStep(readOwn(req).userId, req.body.password, req.body.code));
export const renewSpareCodesController = answer("You have new spare codes", (req) => renewSpareCodes(readOwn(req).userId, req.body.password, req.body.code));
