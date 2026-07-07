import type { Request, RequestHandler } from "express";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import {
  createAttributeDefinition,
  createAttributeGroup,
  disableAttributeDefinition,
  disableAttributeGroup,
  listAttributeDefinitions,
  listAttributeGroups,
  updateAttributeDefinition,
  updateAttributeGroup
} from "../services/productAttribute.service.js";
import type { ListAttributeDefinitionsQuery, ListAttributeGroupsQuery } from "../validations/productAttribute.validation.js";

const readAuthUserId = (req: Request) => {
  const userId = req.authUser?.userId;
  if (!userId) throw new ApiError(401, "Authentication required");
  return userId;
};

export const listAttributeGroupsController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Attribute groups fetched successfully", await listAttributeGroups(req.query as unknown as ListAttributeGroupsQuery));
  } catch (error) {
    next(error);
  }
};

export const createAttributeGroupController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 201, "Attribute group created successfully", { group: await createAttributeGroup(req.body, { userId: readAuthUserId(req) }) });
  } catch (error) {
    next(error);
  }
};

export const updateAttributeGroupController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Attribute group updated successfully", { group: await updateAttributeGroup(req.params.id ?? "", req.body, { userId: readAuthUserId(req) }) });
  } catch (error) {
    next(error);
  }
};

export const disableAttributeGroupController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Attribute group disabled successfully", { group: await disableAttributeGroup(req.params.id ?? "", { userId: readAuthUserId(req) }) });
  } catch (error) {
    next(error);
  }
};

export const listAttributeDefinitionsController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Attribute definitions fetched successfully", await listAttributeDefinitions(req.query as unknown as ListAttributeDefinitionsQuery));
  } catch (error) {
    next(error);
  }
};

export const createAttributeDefinitionController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 201, "Attribute definition created successfully", { definition: await createAttributeDefinition(req.body, { userId: readAuthUserId(req) }) });
  } catch (error) {
    next(error);
  }
};

export const updateAttributeDefinitionController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Attribute definition updated successfully", { definition: await updateAttributeDefinition(req.params.id ?? "", req.body, { userId: readAuthUserId(req) }) });
  } catch (error) {
    next(error);
  }
};

export const disableAttributeDefinitionController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Attribute definition disabled successfully", await disableAttributeDefinition(req.params.id ?? "", { userId: readAuthUserId(req) }));
  } catch (error) {
    next(error);
  }
};
