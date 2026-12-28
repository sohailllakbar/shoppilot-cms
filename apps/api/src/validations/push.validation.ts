import { z } from "zod";
import { newsKinds } from "../models/pushDevice.model.js";
import { isPushAddress, isPushReader } from "../utils/web-push.js";

const kinds = z.array(z.enum(newsKinds)).max(newsKinds.length).transform((chosen) => [...new Set(chosen)]);
const deviceId = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i, "This device is not in our list") });

export const savePushDeviceSchema = z.object({
  body: z
    .object({
      endpoint: z.string().max(1000).refine(isPushAddress, "This browser cannot get news from us"),
      p256dh: z.string().max(200),
      auth: z.string().max(100),
      name: z.string().trim().max(60).default(""),
      /** Left out when the admin only says "I am still here". */
      kinds: kinds.optional()
    })
    .strict()
    .refine(isPushReader, "This browser cannot get news from us")
});

export const changePushDeviceSchema = z.object({ params: deviceId, body: z.object({ kinds }).strict() });
export const pushDeviceIdSchema = z.object({ params: deviceId });
export const forgetPushDeviceSchema = z.object({ body: z.object({ endpoint: z.string().min(1).max(1000) }).strict() });

export type SavePushDeviceInput = z.infer<typeof savePushDeviceSchema>["body"];
export type ChangePushDeviceInput = z.infer<typeof changePushDeviceSchema>["body"];
