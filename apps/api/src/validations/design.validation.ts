import { z } from "zod";
import { designModes } from "../models/designBackup.model.js";
import { storeTypeIds } from "../models/settings.model.js";

const wanted = z.object({ type: z.enum(storeTypeIds), mode: z.enum(designModes).default("design") });
export const chooseDesignSchema = z.object({ body: wanted });
export const triedDesignSchema = z.object({ params: z.object({ token: z.string().min(20).max(2000) }) });
export type ChooseDesignInput = z.infer<typeof wanted>;
