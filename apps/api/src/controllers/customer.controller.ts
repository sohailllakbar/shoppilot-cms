import type { Request, RequestHandler } from "express";
import { getAuthenticatedCustomerAccount, getCustomerByEmail, listCustomers, updateCustomer } from "../services/customer.service.js";
import { addAddress, changeAddress, listAddresses, removeAddress } from "../services/customerAddress.service.js";
import { ApiError } from "../utils/api-error.js";
import { sendSuccess } from "../utils/api-response.js";
import type { CustomerMeQuery, ListCustomersQuery } from "../validations/customer.validation.js";

const readUserId = (req: Request) => {
  if (!req.authUser) throw new ApiError(401, "Authentication required");
  return req.authUser.userId;
};

export const listCustomersController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Customers fetched successfully", await listCustomers(req.query as unknown as ListCustomersQuery));
  } catch (error) {
    next(error);
  }
};

export const getCustomerByEmailController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Customer fetched successfully", await getCustomerByEmail(req.params.email ?? ""));
  } catch (error) {
    next(error);
  }
};

export const updateCustomerController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Customer updated successfully", await updateCustomer(req.params.email ?? "", req.body, readUserId(req)));
  } catch (error) {
    next(error);
  }
};

export const getCustomerMeController: RequestHandler = async (req, res, next) => {
  try {
    sendSuccess(res, 200, "Customer account fetched successfully", await getAuthenticatedCustomerAccount(readUserId(req), req.query as unknown as CustomerMeQuery));
  } catch (error) {
    next(error);
  }
};

const addressController = (message: string, work: (req: Request) => Promise<unknown>): RequestHandler => async (req, res, next) => {
  try {
    sendSuccess(res, 200, message, await work(req));
  } catch (error) {
    next(error);
  }
};

export const listAddressesController = addressController("Addresses fetched successfully", (req) => listAddresses(readUserId(req), req.query.country as string | undefined));
export const addAddressController = addressController("Address saved", (req) => addAddress(readUserId(req), req.body));
export const changeAddressController = addressController("Address saved", (req) => changeAddress(readUserId(req), req.params.id ?? "", req.body));
export const removeAddressController = addressController("Address taken away", (req) => removeAddress(readUserId(req), req.params.id ?? ""));
