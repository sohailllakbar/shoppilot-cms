import { z } from "zod";

/** The parts of an address that only some countries have. What is right in which country is up to utils/address.ts. */
export const addressParts = {
  /** Empty is the country of the shop. */
  country: z.string({ invalid_type_error: "Country must be a string" }).trim().max(100, "This is too long").optional(),
  region: z.string({ invalid_type_error: "State must be a string" }).trim().max(100, "This is too long").optional(),
  postcode: z.string({ invalid_type_error: "Postcode must be a string" }).trim().max(20, "This is too long").optional(),
  addressCode: z.string({ invalid_type_error: "This must be a string" }).trim().max(20, "This is too long").optional()
};
