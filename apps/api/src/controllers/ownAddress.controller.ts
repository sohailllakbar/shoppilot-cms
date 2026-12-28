import type { Request, RequestHandler } from "express";
import { checkOwnAddress, findShopAt, getOwnAddress, mayHaveCertificate, removeOwnAddress, wishForAddress } from "../services/ownAddress.service.js";
import { sendSuccess } from "../utils/api-response.js";

const answer =
  (message: string, work: (req: Request) => Promise<unknown>): RequestHandler =>
  async (req, res, next) => {
    try {
      sendSuccess(res, 200, message, await work(req));
    } catch (error) {
      next(error);
    }
  };

export const getOwnAddressController = answer("Web address fetched successfully", () => getOwnAddress());
export const wishForAddressController = answer("Web address saved", (req) => wishForAddress((req.body as { name: string }).name));
export const checkOwnAddressController = answer("Web address checked", () => checkOwnAddress());
export const removeOwnAddressController = answer("Web address removed", () => removeOwnAddress());
export const shopAtController = answer("Shop found", (req) => findShopAt(String(req.query.host)));

/** For a server that makes certificates by itself: it only looks at the number of the answer. */
export const certificateController: RequestHandler = async (req, res, next) => {
  try {
    res.sendStatus((await mayHaveCertificate(String(req.query.domain))) ? 200 : 404);
  } catch (error) {
    next(error);
  }
};
