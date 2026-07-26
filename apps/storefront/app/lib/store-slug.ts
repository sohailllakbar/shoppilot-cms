/**
 * Resolves which client store a hostname belongs to from its subdomain, e.g.
 * client1.shoppilot.app -> "client1", client1.localhost:3000 -> "client1" (dev).
 * The bare apex domain, "www", and plain localhost resolve to null, which keeps
 * single-store deployments and local dev unchanged. Pure and dependency-free so
 * it's safe to import from edge middleware, server components, and client code.
 */
export const resolveStoreSlugFromHost = (host: string): string | null => {
  const hostname = host.split(":")[0] ?? "";
  const parts = hostname.split(".").filter(Boolean);
  const isLocalhost = parts[parts.length - 1] === "localhost";
  const minPartsForSubdomain = isLocalhost ? 2 : 3;

  if (parts.length < minPartsForSubdomain) return null;

  const [first] = parts;
  if (!first || first === "www") return null;

  return first;
};

export const storeSlugHeaderName = "x-store-slug";
