/**
 * Resolves which client store a hostname belongs to from its subdomain, e.g.
 * client1.shoppilot.app -> "client1", client1.localhost:3000 -> "client1" (dev).
 * The bare apex domain, "www", plain localhost and a bare IP address resolve to null, which keeps
 * single-store deployments and local dev unchanged. Pure and dependency-free so
 * it's safe to import anywhere (browser or non-DOM code).
 */
// In "mystore.com.pk" or "mystore.co.uk" the ending has two parts, so "mystore" is the shop's own name.
const twoPartEnding = /\.(com|co|net|org|web)\.[a-z]{2}$/i;

export const resolveStoreSlugFromHost = (host: string): string | null => {
  const hostname = host.split(":")[0] ?? "";
  const parts = hostname.split(".").filter(Boolean);
  const isLocalhost = parts[parts.length - 1] === "localhost";
  const minPartsForSubdomain = isLocalhost ? 2 : twoPartEnding.test(hostname) ? 4 : 3;

  if (parts.length < minPartsForSubdomain || /^[\d.]+$/.test(hostname)) return null;

  const [first] = parts;
  if (!first || first === "www") return null;

  return first;
};

/** On a page at an address of its own ("noor.pk"), the web server writes the short name of the shop here. */
export const shopOfPage = "data-shop";

/** An address that leads to us and belongs to no shop. The API knows no shop with this name, so nothing is shown. */
export const noShop = "?";

export const storeSlugHeaderName = "x-store-slug";
