import { fetchStorefrontApi } from "./storefront";

export type NavigationItem = {
  _id: string;
  label: string;
  linkType: "dropdown" | "collection" | "category" | "product" | "page" | "custom";
  linkValue: string;
  parentId: string | null;
  opensInNewTab: boolean;
};

export const navHref = (item: NavigationItem) => {
  if (item.linkType === "dropdown") return "#";
  if (item.linkType === "collection") return `/collections/${item.linkValue}`;
  if (item.linkType === "category") return `/categories/${item.linkValue}`;
  if (item.linkType === "product") return `/products/${item.linkValue}`;
  if (item.linkType === "page") return `/pages/${item.linkValue}`;
  return item.linkValue;
};

/** The links the owner made for one place in the store, in the owner's order. */
export const loadNavigation = async (location: "header" | "footer") =>
  (await fetchStorefrontApi<{ navigationItems?: NavigationItem[] }>(`/api/navigation/active?location=${location}`, {}, 0))?.navigationItems ?? null;
