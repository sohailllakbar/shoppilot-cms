import { apiFetch } from "../lib/api";
import type { NavigationItem, NavigationLinkType } from "./types";

/** Something a link can open: a page of the store, a collection, a category, a page the owner wrote or a product. */
export type Destination = { linkType: NavigationLinkType; linkValue: string; label: string };
export type DestinationGroup = { title: string; linkType: NavigationLinkType; choices: Destination[]; isComplete: boolean };

const storePages: Array<[linkValue: string, label: string]> = [
  ["/", "Home"],
  ["/products", "All products"],
  ["/categories", "All categories"],
  ["/reviews", "Customer reviews"],
  ["/faqs", "Questions and answers"],
  ["/contact", "Contact"],
  ["/track-order", "Track your order"],
  ["/account", "Account"],
  ["/wishlist", "Wishlist"],
  ["/cart", "Basket"]
];

const limit = 100;
type Named = { slug?: string; name?: string; title?: string };

const group = async (title: string, linkType: NavigationLinkType, path: string, key: string): Promise<DestinationGroup> => {
  try {
    const { data } = await apiFetch<Record<string, Named[]>>(`${path}?page=1&limit=${limit}&${linkType === "page" ? "status=published" : "isActive=true"}`);
    const found = data?.[key] ?? [];
    return {
      title,
      linkType,
      choices: found.flatMap((item) => (item.slug ? [{ linkType, linkValue: item.slug, label: item.name || item.title || item.slug }] : [])),
      isComplete: found.length < limit
    };
  } catch {
    return { title, linkType, choices: [], isComplete: false };
  }
};

export const loadDestinations = async (): Promise<DestinationGroup[]> => [
  { title: "Pages of your store", linkType: "custom", choices: storePages.map(([linkValue, label]) => ({ linkType: "custom", linkValue, label })), isComplete: false },
  ...(await Promise.all([
    group("Categories", "category", "/api/categories", "items"),
    group("Collections", "collection", "/api/collections", "collections"),
    group("Pages you wrote", "page", "/api/pages", "pages"),
    group("Products", "product", "/api/products", "items")
  ]))
];

export const sameDestination = (one: Pick<Destination, "linkType" | "linkValue">, other: Pick<Destination, "linkType" | "linkValue">) => one.linkType === other.linkType && one.linkValue === other.linkValue;

const kindWords: Record<NavigationLinkType, string> = { dropdown: "", custom: "", category: "category", collection: "collection", page: "page", product: "product" };

/** One plain sentence about what a link does, and whether shoppers would land on a missing page. */
export const describeLink = (item: NavigationItem, groups: DestinationGroup[]) => {
  if (item.linkType === "dropdown") return { text: "Only opens the links under it", isMissing: false };
  const from = groups.find((entry) => entry.linkType === item.linkType);
  const found = from?.choices.find((choice) => sameDestination(choice, item));
  const isMissing = item.linkType !== "custom" && Boolean(from?.isComplete) && !found;
  return { text: `Opens ${kindWords[item.linkType] ? `the ${kindWords[item.linkType]} ` : ""}${found?.label ?? item.linkValue}`, isMissing };
};

/** "instagram.com/shop" and "products" are what people type; the store needs the full address. */
export const tidyAddress = (typed: string) => {
  const address = typed.trim();
  if (!address || /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(address)) return address;
  return /^[\w-]+(\.[\w-]+)+([/?#]|$)/.test(address) ? `https://${address}` : `/${address}`;
};
