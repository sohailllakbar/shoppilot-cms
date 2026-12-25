import { getStoredUser } from "./auth";

const storefrontAddress = (process.env.NEXT_PUBLIC_STOREFRONT_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** The store of the person who is signed in. "https://{slug}.example.com" gives every store its own address. */
export const storefrontUrl = (path = "/") => {
  const slug = getStoredUser()?.storeSlug;
  const base = storefrontAddress.replace("{slug}.", slug ? `${slug}.` : "");
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
};
