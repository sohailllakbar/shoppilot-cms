import { z } from "zod";

export const wishAddressSchema = z.object({ body: z.object({ name: z.string().trim().min(1, "Please write your address").max(300, "This address is too long") }) });

const host = z.string().trim().toLowerCase().min(1).max(253);
export const shopAtSchema = z.object({ query: z.object({ host }) });
/** The server that asks calls it "domain". */
export const certificateSchema = z.object({ query: z.object({ domain: host }) });
