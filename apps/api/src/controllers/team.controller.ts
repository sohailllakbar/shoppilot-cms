import type { Request, RequestHandler } from "express";
import { addTeamMember, giveNewPassword, helpWithSecondStep, listTeam, updateTeamMember } from "../services/team.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";

/** The store and the person always come from the session, never from the request itself. */
const readSession = (req: Request) => {
  if (!req.authUser?.storeId) throw new ApiError(401, "Authentication required");
  return { storeId: req.authUser.storeId, actor: { userId: req.authUser.userId, impersonatedBy: req.authUser.impersonatedBy } };
};
const readId = (req: Request) => req.params.id ?? "";

export const listTeamController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Team fetched successfully", await listTeam(readSession(req).storeId));
  } catch (error) {
    next(error);
  }
};

export const addTeamMemberController: RequestHandler = async (req, res, next) => {
  try {
    const { storeId, actor } = readSession(req);
    sendSuccess(res, 201, "Person added successfully", await addTeamMember(storeId, req.body, actor));
  } catch (error) {
    next(error);
  }
};

export const updateTeamMemberController: RequestHandler = async (req, res, next) => {
  try {
    const { storeId, actor } = readSession(req);
    sendSuccess(res, 200, "Person changed successfully", { member: await updateTeamMember(storeId, readId(req), req.body, actor) });
  } catch (error) {
    next(error);
  }
};

export const helpWithSecondStepController: RequestHandler = async (req, res, next) => {
  try {
    const { storeId, actor } = readSession(req);
    sendSuccess(res, 200, "The second step is off", await helpWithSecondStep(storeId, readId(req), actor));
  } catch (error) {
    next(error);
  }
};

export const giveNewPasswordController: RequestHandler = async (req, res, next) => {
  try {
    const { storeId, actor } = readSession(req);
    sendSuccess(res, 200, "New password made successfully", await giveNewPassword(storeId, readId(req), actor));
  } catch (error) {
    next(error);
  }
};
