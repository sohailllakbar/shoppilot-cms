import { loadStorefrontApi, type Product } from "../../lib/storefront";

/** The questions of the owner. What is behind each answer stays on the server. */
export type ShopFinder = { title: string; text: string; result: "products" | "routine"; questions: Array<{ text: string; isMany: boolean; answers: Array<{ label: string }> }> };
export type FoundProducts = { result: "products" | "routine"; found: Array<{ label: string; reasons: string[]; product: Product }> };
export type FinderLoaderData = { finder: ShopFinder | null };

export const finderLoader = () => loadStorefrontApi<FinderLoaderData>("/api/finder", { finder: null });
