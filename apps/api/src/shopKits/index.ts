import type { StoreTypeId } from "../models/settings.model.js";
import { clothes } from "./clothes.js";
import { jewellery } from "./jewellery.js";
import { skincare } from "./skincare.js";
import type { ShopKit } from "./types.js";

/** What a new shop of each trade starts with. */
export const shopKits: Partial<Record<StoreTypeId, ShopKit>> = { clothes, jewellery, skincare };

export type { ShopKit } from "./types.js";
