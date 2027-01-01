import { z } from "zod";

const company = z.object({ company: z.string().trim().regex(/^[a-z\d-]{2,30}$/, "We do not know this payment company") });

export const companySchema = z.object({ params: company });

export const saveKeysSchema = z.object({
  params: company,
  body: z.object({
    /** By the name of each key. Empty keeps the one from before. */
    keys: z.record(z.string().max(40), z.string({ invalid_type_error: "A key is a text" }).trim().max(500, "This is too long for a key"), { required_error: "Please fill in the keys", invalid_type_error: "Please fill in the keys" })
  })
});

export const switchCompanySchema = z.object({
  params: company,
  body: z.object({ isOn: z.boolean({ required_error: "Please say on or off", invalid_type_error: "Please say on or off" }) })
});
