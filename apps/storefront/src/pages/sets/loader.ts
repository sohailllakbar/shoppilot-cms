import { loadStorefrontApi, type ProductSet } from "../../lib/storefront";

export type SetsLoaderData = { sets: ProductSet[] };

export const setsLoader = () => loadStorefrontApi<SetsLoaderData>("/api/offers/sets", { sets: [] });
