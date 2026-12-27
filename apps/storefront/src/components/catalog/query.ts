export type CatalogParams = {
  q?: string;
  /** How many products are open already. "Show more" adds to it, so going back finds them all again. */
  show?: string;
  category?: string;
  minPrice?: string;
  maxPrice?: string;
  stock?: string;
  sale?: string;
  size?: string;
  color?: string;
  tag?: string;
  /** "metal:Gold|stone:Pearl" */
  attribute?: string;
  sort?: string;
};

export const cleanCatalogParam = (value?: string) => (value || "").trim();

export const listStep = 24;
const mostAtOnce = 96;
const mostInList = 960;

/** The parts to ask the API for, so that the first `show` products are there. It gives 100 at once at most. */
export const listParts = (show?: string): Array<{ page: number; limit: number }> => {
  const wanted = Math.min(mostInList, Math.max(1, Math.ceil((Number(show) || 0) / listStep)) * listStep);
  if (wanted <= mostAtOnce) return [{ page: 1, limit: wanted }];
  return Array.from({ length: Math.ceil(wanted / mostAtOnce) }, (_, index) => ({ page: index + 1, limit: mostAtOnce }));
};

export const hasCatalogFilters = (params: CatalogParams) =>
  Boolean(params.category || params.minPrice || params.maxPrice || params.stock || params.sale || params.size || params.color || params.tag || params.attribute || (params.sort && params.sort !== "relevance" && params.sort !== "featured"));

const joinedBy: Record<string, string> = { size: ",", color: ",", attribute: "|" };

/** The choices in the page address. Ticking several sizes sends "size" several times; they are kept as "M,L". */
export const readCatalogParams = (request: Pick<Request, "url">): CatalogParams => {
  const params: Record<string, string> = {};
  new URL(request.url).searchParams.forEach((value, key) => {
    params[key] = params[key] && joinedBy[key] ? `${params[key]}${joinedBy[key]}${value}` : value;
  });
  return params as CatalogParams;
};

export const splitChoices = (value?: string, by = ",") => (value ?? "").split(by).map((item) => item.trim()).filter(Boolean);

export const buildProductCatalogQuery = (params: CatalogParams, page: number, limit: number) => {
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

export const buildCollectionCatalogQuery = (params: CatalogParams, page: number, limit: number) => {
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
