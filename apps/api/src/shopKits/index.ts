import type { StoreTypeId } from "../models/settings.model.js";
import { clothes } from "./clothes.js";
import { electronics } from "./electronics.js";
import { haircare } from "./haircare.js";
import { home } from "./home.js";
import { jewellery } from "./jewellery.js";
import { other } from "./other.js";
import { perfume } from "./perfume.js";
import { shoes } from "./shoes.js";
import { skincare } from "./skincare.js";
import type { ShopKit } from "./types.js";

/** What a new shop of each trade starts with. */
export const shopKits: Record<StoreTypeId, ShopKit> = { clothes, jewellery, skincare, haircare, shoes, perfume, home, electronics, other };

export type { ShopKit } from "./types.js";
