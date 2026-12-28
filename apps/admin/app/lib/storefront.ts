import { getStoredUser } from "./auth";

const storefrontAddress = (process.env.NEXT_PUBLIC_STOREFRONT_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** The store of the person who is signed in. "https://{slug}.example.com" gives every store its own address. */
export const storefrontUrl = (path = "/") => {
  const { storeSlug: slug, storeAddress } = getStoredUser() ?? {};
  const base = storeAddress ?? storefrontAddress.replace("{slug}.", slug ? `${slug}.` : "");
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
};

/**
 * The address of any store, for the platform admin. On a developer's computer every store has one at
 * {slug}.localhost. Null when this website has only one address for one store.
 */
export const addressOfStore = (slug: string, path = "/") => {
  const base = storefrontAddress.includes("{slug}") ? storefrontAddress.replace("{slug}", slug) : storefrontAddress.replace("://localhost", `://${slug}.localhost`);
  return base === storefrontAddress ? null : `${base}${path}`;
};
