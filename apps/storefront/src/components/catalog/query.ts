export type CatalogParams = {
  q?: string;
  page?: string;
  category?: string;
  minPrice?: string;
  maxPrice?: string;
  stock?: string;
  sale?: string;
  size?: string;
  color?: string;
  tag?: string;
  attribute?: string;
  sort?: string;
};

export const cleanCatalogParam = (value?: string) => (value || "").trim();

export const normaliseCatalogPage = (value?: string) => {
  const page = Number(value || "1");
  return Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
};

export const hasCatalogFilters = (params: CatalogParams) =>
  Boolean(params.category || params.minPrice || params.maxPrice || params.stock || params.sale || params.size || params.color || params.tag || params.attribute || (params.sort && params.sort !== "relevance" && params.sort !== "featured"));

/** The choices in the page address. Ticking several sizes sends "size" several times; they are kept as "M,L". */
export const readCatalogParams = (request: Pick<Request, "url">): CatalogParams => {
  const params: Record<string, string> = {};
  new URL(request.url).searchParams.forEach((value, key) => {
    params[key] = params[key] && (key === "size" || key === "color") ? `${params[key]},${value}` : value;
  });
  return params as CatalogParams;
};

export const splitChoices = (value?: string) => (value ?? "").split(",").map((item) => item.trim()).filter(Boolean);

export const buildProductCatalogQuery = (params: CatalogParams, page: number, limit = 12) => {
  const query = new URLSearchParams({ page: String(page), limit: String(limit), isActive: "true" });
  const q = cleanCatalogParam(params.q);
  if (q) query.set("search", q);
  if (params.category) query.set("category", params.category);
  if (params.minPrice) query.set("minPrice", params.minPrice);
  if (params.maxPrice) query.set("maxPrice", params.maxPrice);
  if (params.stock === "in") query.set("inStockOnly", "true");
  if (params.sale === "true") query.set("onSale", "true");
  if (params.size) query.set("size", params.size);
  if (params.color) query.set("color", params.color);
  if (params.tag) query.set("tag", params.tag);
  if (params.attribute) query.set("attribute", params.attribute);
  if (params.sort) query.set("sort", params.sort);
  return query;
};

export const buildCollectionCatalogQuery = (params: CatalogParams, page: number, limit = 12) => {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  const q = cleanCatalogParam(params.q);
  if (q) query.set("search", q);
  if (params.category) query.set("category", params.category);
  if (params.minPrice) query.set("minPrice", params.minPrice);
  if (params.maxPrice) query.set("maxPrice", params.maxPrice);
  if (params.stock === "in") query.set("inStockOnly", "true");
  if (params.sale === "true") query.set("onSale", "true");
  if (params.size) query.set("size", params.size);
  if (params.color) query.set("color", params.color);
  if (params.tag) query.set("tag", params.tag);
  if (params.attribute) query.set("attribute", params.attribute);
  if (params.sort) query.set("sort", params.sort);
  return query;
};
