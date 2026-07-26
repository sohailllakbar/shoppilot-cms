export const storefrontBaseUrl = (process.env.NEXT_PUBLIC_STOREFRONT_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const storefrontUrl = (path = "/") => {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${storefrontBaseUrl}${normalizedPath}`;
};
