import { Form, Link, useSubmit } from "react-router-dom";
import type { ReactNode } from "react";
import { PageBanner } from "../PageBanner";
import { ProductCard } from "../ProductCard";
import { cssColor } from "../../lib/productOptions";
import { fetchStorefrontApi, type Category, type Product } from "../../lib/storefront";
import { CatalogFilterDrawer } from "./CatalogFilterDrawer";

export type CatalogParams = {
  q?: string;
  page?: string;
  category?: string;
  minPrice?: string;
  maxPrice?: string;
  stock?: string;
  size?: string;
  color?: string;
  tag?: string;
  attribute?: string;
  sort?: string;
};

export type CatalogFilterOption = {
  label: string;
  value: string;
};

export type CatalogFilterOptions = {
  sizes: string[];
  colors: { label: string; hex: string }[];
  price: { min: number; max: number } | null;
  tags: CatalogFilterOption[];
  attributes: CatalogFilterOption[];
};

export type CatalogContext = "products" | "collection" | "category" | "search";

const searchSortOptions: CatalogFilterOption[] = [
  { label: "Relevance", value: "relevance" },
  { label: "Newest", value: "newest" },
  { label: "Price: Low to High", value: "price-asc" },
  { label: "Price: High to Low", value: "price-desc" }
];

const browsingSortOptions: CatalogFilterOption[] = [
  { label: "Featured", value: "featured" },
  { label: "Newest", value: "newest" },
  { label: "Price: Low to High", value: "price-asc" },
  { label: "Price: High to Low", value: "price-desc" }
];

export const cleanCatalogParam = (value?: string) => (value || "").trim();

export const normaliseCatalogPage = (value?: string) => {
  const page = Number(value || "1");
  return Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
};

export const hasCatalogFilters = (params: CatalogParams) =>
  Boolean(params.category || params.minPrice || params.maxPrice || params.stock || params.size || params.color || params.tag || params.attribute || (params.sort && params.sort !== "relevance" && params.sort !== "featured"));

const noFilterOptions: CatalogFilterOptions = { sizes: [], colors: [], tags: [], attributes: [], price: null };

/** What can be chosen in the filter panel, for the whole shop, one category or one collection. */
export const loadCatalogFilters = async (scope: { category?: string; collection?: string } = {}): Promise<CatalogFilterOptions> => {
  const query = new URLSearchParams(scope).toString();
  const data = await fetchStorefrontApi<{ filters: CatalogFilterOptions }>(`/api/products/filters${query ? `?${query}` : ""}`, { filters: noFilterOptions });
  return data.filters;
};

/** The choices in the page address. Ticking several sizes sends "size" several times; they are kept as "M,L". */
export const readCatalogParams = (request: Request): CatalogParams => {
  const params: Record<string, string> = {};
  new URL(request.url).searchParams.forEach((value, key) => {
    params[key] = params[key] && (key === "size" || key === "color") ? `${params[key]},${value}` : value;
  });
  return params as CatalogParams;
};

const splitChoices = (value?: string) => (value ?? "").split(",").map((item) => item.trim()).filter(Boolean);

export const buildProductCatalogQuery = (params: CatalogParams, page: number, limit = 12) => {
  const query = new URLSearchParams({ page: String(page), limit: String(limit), isActive: "true" });
  const q = cleanCatalogParam(params.q);
  if (q) query.set("search", q);
  if (params.category) query.set("category", params.category);
  if (params.minPrice) query.set("minPrice", params.minPrice);
  if (params.maxPrice) query.set("maxPrice", params.maxPrice);
  if (params.stock === "in") query.set("inStockOnly", "true");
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
  if (params.size) query.set("size", params.size);
  if (params.color) query.set("color", params.color);
  if (params.tag) query.set("tag", params.tag);
  if (params.attribute) query.set("attribute", params.attribute);
  if (params.sort) query.set("sort", params.sort);
  return query;
};

const humanizeAttribute = (value: string) => {
  const [key, ...rest] = value.split(":");
  return `${key}: ${rest.join(":")}`;
};

const sortOptionsForContext = (context: CatalogContext) => (context === "search" ? searchSortOptions : browsingSortOptions);

const formatCount = (total: number) => `${total} ${total === 1 ? "result" : "results"}`;

const pageHref = (basePath: string, params: CatalogParams, overrides: Partial<CatalogParams>, preserveKeys: (keyof CatalogParams)[] = []) => {
  const query = new URLSearchParams();
  const next = { ...params, ...overrides };
  Object.entries(next).forEach(([key, value]) => {
    const cleaned = cleanCatalogParam(value);
    if (cleaned) query.set(key, cleaned);
  });
  preserveKeys.forEach((key) => {
    const value = cleanCatalogParam(params[key]);
    if (value && !query.has(key)) query.set(key, value);
  });
  return `${basePath}${query.toString() ? `?${query.toString()}` : ""}`;
};

/** `rest` is what stays in the address when this one is removed, such as the other chosen sizes. */
type ActiveFilter = { key: keyof CatalogParams; label: string; value: string; rest?: string };

function buildActiveFilters(params: CatalogParams, context: CatalogContext, activeCategory?: Category) {
  const filters: ActiveFilter[] = [];
  const sortOptions = sortOptionsForContext(context);
  if (params.q) filters.push({ key: "q", label: `Keyword: ${params.q}`, value: params.q });
  if (params.category && activeCategory) filters.push({ key: "category", label: `Category: ${activeCategory.name}`, value: params.category });
  if (params.minPrice) filters.push({ key: "minPrice", label: `Min ${params.minPrice}`, value: params.minPrice });
  if (params.maxPrice) filters.push({ key: "maxPrice", label: `Max ${params.maxPrice}`, value: params.maxPrice });
  (["size", "color"] as const).forEach((key) => {
    const chosen = splitChoices(params[key]);
    chosen.forEach((value) => filters.push({ key, label: `${key === "size" ? "Size" : "Colour"}: ${value}`, value, rest: chosen.filter((item) => item !== value).join(",") }));
  });
  if (params.stock === "in") filters.push({ key: "stock", label: "In stock", value: "in" });
  if (params.tag) filters.push({ key: "tag", label: `Tag: ${params.tag}`, value: params.tag });
  if (params.attribute) filters.push({ key: "attribute", label: humanizeAttribute(params.attribute), value: params.attribute });
  if (params.sort && params.sort !== "relevance" && params.sort !== "featured") filters.push({ key: "sort", label: sortOptions.find((option) => option.value === params.sort)?.label ?? params.sort, value: params.sort });
  return filters;
}

export function CatalogPageShell({
  context,
  label,
  title,
  description,
  basePath,
  params,
  products,
  total,
  page,
  totalPages,
  categories,
  filterOptions,
  currency,
  emptyTitle,
  emptyDescription,
  heroImage,
  mobileHeroImage,
  startState,
  note
}: {
  context: CatalogContext;
  label: string;
  title: ReactNode;
  description: string;
  basePath: string;
  params: CatalogParams;
  products: Product[];
  total: number;
  page: number;
  totalPages: number;
  categories: Category[];
  filterOptions: CatalogFilterOptions;
  currency: string;
  emptyTitle: string;
  emptyDescription: string;
  heroImage?: string;
  mobileHeroImage?: string;
  startState?: ReactNode;
  /** A short message above the products. */
  note?: string;
}) {
  const activeCategory = categories.find((category) => category._id === params.category);
  const activeFilters = buildActiveFilters(params, context, activeCategory);
  const filterCount = activeFilters.filter((filter) => filter.key !== "q").length;
  const hasProducts = products.length > 0;
  const parentCrumb = context === "category" ? { label: "Categories", to: "/categories" } : context === "collection" ? { label: "Collections", to: "/collections" } : null;

  return (
    <>
      <PageBanner
        title={title}
        current={context === "search" ? label : undefined}
        parent={parentCrumb}
        description={context === "category" || context === "collection" ? description : undefined}
        image={heroImage}
        mobileImage={mobileHeroImage}
      >
        {context === "search" ? (
          <Form action="/search" className="mt-4 flex w-full max-w-xl gap-2">
            <input name="q" aria-label="Search products" defaultValue={params.q || ""} placeholder="Search bags, dresses, shoes, SKU..." className="min-h-12 min-w-0 flex-1 rounded-full border border-transparent bg-white px-5 text-sm font-medium text-slate-950 outline-none focus:ring-4 focus:ring-white/30" />
            <button className="min-h-12 rounded-full border border-white bg-white/10 px-6 text-sm font-bold text-white transition hover:bg-white hover:text-slate-950 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/30">Search</button>
          </Form>
        ) : null}
      </PageBanner>

      <div className="bg-white">
      <section className="mx-auto max-w-[1500px] px-4 pb-10 sm:px-6 lg:px-10 lg:pb-14">
        {startState ? (
          <div className="pt-6 sm:pt-10">{startState}</div>
        ) : (
          <>
            <div className="border-b border-slate-200 py-3 sm:py-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-4">
                  <CatalogFilterDrawer activeCount={filterCount} clearHref={context === "search" && params.q ? `/search?q=${encodeURIComponent(params.q)}` : basePath}>
                    <CatalogFilterPanel context={context} basePath={basePath} params={params} categories={categories} filterOptions={filterOptions} preserveSearch={context === "search"} />
                  </CatalogFilterDrawer>
                  <p className="hidden text-sm text-slate-500 sm:block">{formatCount(total)}</p>
                </div>
                <CatalogSortDropdown context={context} basePath={basePath} params={params} />
              </div>
              <CatalogActiveFilters basePath={basePath} filters={activeFilters} params={params} preserveSearch={context === "search"} />
            </div>

            <div className="mt-5 sm:mt-7">
              {hasProducts ? (
                <>
                  {note ? <p role="status" className="mb-5 rounded-lg bg-[#faf6ef] px-4 py-3 text-sm font-medium text-slate-700">{note}</p> : null}
                  <CatalogProductGrid products={products} currency={currency} />
                  {totalPages > 1 ? <CatalogPagination basePath={basePath} params={params} page={page} totalPages={totalPages} /> : null}
                </>
              ) : (
                <CatalogEmptyState title={emptyTitle} description={emptyDescription} clearHref={context === "search" && params.q ? `/search?q=${encodeURIComponent(params.q)}` : basePath} />
              )}
            </div>
          </>
        )}
      </section>
      </div>
    </>
  );
}

const choiceClass = "inline-flex min-h-11 items-center rounded-full border border-slate-300 bg-white text-sm font-medium text-slate-800 transition hover:border-slate-950 peer-checked:border-brand peer-checked:bg-brand peer-checked:text-on-brand peer-focus-visible:ring-4 peer-focus-visible:ring-slate-950/20";

const isChosen = (chosen: string | undefined, value: string) => splitChoices(chosen).some((item) => item.toLowerCase() === value.toLowerCase());

function CatalogFilterPanel({ context, basePath, params, categories, filterOptions, preserveSearch }: { context: CatalogContext; basePath: string; params: CatalogParams; categories: Category[]; filterOptions: CatalogFilterOptions; preserveSearch: boolean }) {
  const defaultSort = context === "search" ? "relevance" : "featured";
  return (
    <Form id="catalog-filters" action={basePath} className="space-y-6">
      {preserveSearch ? <input type="hidden" name="q" value={params.q || ""} /> : null}
      <input type="hidden" name="sort" value={params.sort || defaultSort} />
      {categories.length ? (
        <FilterSection title="Category">
          <select name="category" aria-label="Category" defaultValue={params.category || ""} className="min-h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 text-sm font-semibold outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10">
            <option value="">All categories</option>
            {categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}
          </select>
        </FilterSection>
      ) : null}

      {filterOptions.sizes.length ? (
        <FilterSection title="Size">
          <div className="flex flex-wrap gap-2">
            {filterOptions.sizes.map((size) => (
              <label key={size} className="cursor-pointer">
                <input type="checkbox" name="size" value={size} defaultChecked={isChosen(params.size, size)} className="peer sr-only" />
                <span className={`${choiceClass} min-w-12 justify-center px-3`}>{size}</span>
              </label>
            ))}
          </div>
        </FilterSection>
      ) : null}

      {filterOptions.colors.length ? (
        <FilterSection title="Colour">
          <div className="flex flex-wrap gap-2">
            {filterOptions.colors.map((color) => {
              const swatch = color.hex || cssColor(color.label);
              return (
                <label key={color.label} className="cursor-pointer">
                  <input type="checkbox" name="color" value={color.label} defaultChecked={isChosen(params.color, color.label)} className="peer sr-only" />
                  <span className={`${choiceClass} gap-2 px-3.5`}>
                    {swatch ? <span aria-hidden="true" className="h-4 w-4 rounded-full ring-1 ring-slate-400" style={{ background: swatch }} /> : null}
                    {color.label}
                  </span>
                </label>
              );
            })}
          </div>
        </FilterSection>
      ) : null}

      <FilterSection title="Price range">
        <div className="grid grid-cols-2 gap-2">
          <input name="minPrice" aria-label="Minimum price" inputMode="numeric" type="number" min="0" defaultValue={params.minPrice || ""} placeholder={filterOptions.price ? `From ${Math.floor(filterOptions.price.min)}` : "Min"} className="min-h-12 min-w-0 rounded-2xl border border-slate-300 bg-white px-4 text-sm outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10" />
          <input name="maxPrice" aria-label="Maximum price" inputMode="numeric" type="number" min="0" defaultValue={params.maxPrice || ""} placeholder={filterOptions.price ? `To ${Math.ceil(filterOptions.price.max)}` : "Max"} className="min-h-12 min-w-0 rounded-2xl border border-slate-300 bg-white px-4 text-sm outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10" />
        </div>
      </FilterSection>

      <FilterSection title="Availability">
        <label className="flex min-h-12 items-center gap-3 rounded-2xl border border-slate-200 bg-[#fbfaf8] px-4 py-3 text-sm font-semibold text-slate-700">
          <input name="stock" type="checkbox" value="in" defaultChecked={params.stock === "in"} className="h-4 w-4 accent-brand-ink" />
          In stock only
        </label>
      </FilterSection>

      {filterOptions.tags.length ? (
        <FilterSection title="Tags">
          <select name="tag" aria-label="Tag" defaultValue={params.tag || ""} className="min-h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 text-sm font-semibold outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10">
            <option value="">Any tag</option>
            {filterOptions.tags.map((tag) => <option key={tag.value} value={tag.value}>{tag.label}</option>)}
          </select>
        </FilterSection>
      ) : null}

      {filterOptions.attributes.length ? (
        <FilterSection title="Attributes">
          <select name="attribute" aria-label="Attribute" defaultValue={params.attribute || ""} className="min-h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 text-sm font-semibold outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10">
            <option value="">Any attribute</option>
            {filterOptions.attributes.map((attribute) => <option key={attribute.value} value={attribute.value}>{attribute.label}</option>)}
          </select>
        </FilterSection>
      ) : null}

    </Form>
  );
}

function CatalogSortDropdown({ context, basePath, params }: { context: CatalogContext; basePath: string; params: CatalogParams }) {
  const submit = useSubmit();
  const options = sortOptionsForContext(context);
  const defaultSort = context === "search" ? "relevance" : "featured";
  return (
    <Form action={basePath} className="min-w-0">
      {(["q", "category", "minPrice", "maxPrice", "stock", "size", "color", "tag", "attribute"] as (keyof CatalogParams)[]).map((key) => (
        params[key] ? <input key={key} type="hidden" name={key} value={params[key]} /> : null
      ))}
      <label className="sr-only" htmlFor="catalog-sort">Sort products</label>
      <select id="catalog-sort" name="sort" key={params.sort || defaultSort} defaultValue={params.sort || defaultSort} onChange={(event) => submit(event.currentTarget.form)} className="min-h-11 w-full min-w-0 rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10 sm:min-w-[220px]">
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </Form>
  );
}

function CatalogActiveFilters({ basePath, filters, params, preserveSearch }: { basePath: string; filters: ActiveFilter[]; params: CatalogParams; preserveSearch: boolean }) {
  if (!filters.length) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      {filters.map((filter) => (
        <Link key={`${filter.key}-${filter.value}`} to={pageHref(basePath, params, { [filter.key]: filter.rest ?? "", page: "" }, preserveSearch ? ["q"] : [])} className="rounded-full border border-[#e8dfd2] bg-[#fbfaf8] px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">
          {filter.label} <span aria-hidden="true">x</span>
        </Link>
      ))}
      <Link to={preserveSearch && params.q ? `${basePath}?q=${encodeURIComponent(params.q)}` : basePath} className="rounded-full px-3 py-2 text-xs font-bold text-slate-500 underline">Clear all</Link>
    </div>
  );
}

function CatalogProductGrid({ products, currency }: { products: Product[]; currency: string }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-4 sm:gap-y-10 md:grid-cols-3 xl:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product._id} product={product} currency={currency} presentation="editorial" showDescription={false} showStock={false} />
      ))}
    </div>
  );
}

function CatalogPagination({ basePath, params, page, totalPages }: { basePath: string; params: CatalogParams; page: number; totalPages: number }) {
  return (
    <div className="mt-10 flex flex-col items-center gap-4 border-t border-slate-200 pt-6 sm:flex-row sm:justify-between">
      <p className="text-sm font-semibold text-slate-500">Page {page} of {totalPages}</p>
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <Link to={pageHref(basePath, params, { page: String(Math.max(1, page - 1)) })} aria-disabled={page <= 1} className={`inline-flex min-h-11 items-center justify-center rounded-2xl border border-slate-300 px-4 py-2 text-sm font-bold transition ${page <= 1 ? "pointer-events-none text-slate-300" : "text-slate-700 hover:border-slate-950 hover:bg-slate-50"}`}>Previous</Link>
        <Link to={pageHref(basePath, params, { page: String(Math.min(totalPages, page + 1)) })} aria-disabled={page >= totalPages} className={`inline-flex min-h-11 items-center justify-center rounded-2xl border border-slate-300 px-4 py-2 text-sm font-bold transition ${page >= totalPages ? "pointer-events-none text-slate-300" : "text-slate-700 hover:border-slate-950 hover:bg-slate-50"}`}>Next</Link>
      </div>
    </div>
  );
}

function CatalogEmptyState({ title, description, clearHref }: { title: string; description: string; clearHref: string }) {
  return (
    <div className="rounded-3xl border border-dashed border-[#d8cbb9] bg-white p-8 text-center shadow-[0_18px_50px_rgba(69,48,27,0.07)] sm:p-12">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">No matches</p>
      <h2 className="mt-2 text-2xl font-semibold text-slate-950">{title}</h2>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-500">{description}</p>
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        <Link to={clearHref} className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-slate-300 px-5 py-3 text-sm font-bold text-slate-700 transition hover:border-slate-950 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">Clear filters</Link>
        <Link to="/products" className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-brand px-5 py-3 text-sm font-bold text-on-brand shadow-lg transition hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">Browse catalog</Link>
      </div>
    </div>
  );
}

function FilterSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-slate-500">{title}</h2>
      {children}
    </section>
  );
}

export function CatalogSkeleton({ title = "Loading catalog" }: { label?: string; title?: string }) {
  return (
    <>
      <header className="bg-[#0b0b0d] px-4 py-7 text-center text-white sm:py-10">
        <h1 className="text-2xl font-semibold tracking-[-0.02em] sm:text-4xl">{title}</h1>
      </header>
      <section className="mx-auto max-w-[1500px] px-4 pb-10 sm:px-6 lg:px-10">
        <div className="border-b border-slate-200 py-3 sm:py-4">
          <div className="h-11 animate-pulse rounded-full bg-slate-100" />
        </div>
        <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-7 sm:mt-7 sm:gap-x-4 sm:gap-y-10 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="space-y-3">
              <div className="aspect-[4/5] animate-pulse rounded-sm bg-slate-100" />
              <div className="h-4 animate-pulse rounded-full bg-slate-200" />
              <div className="h-4 w-2/3 animate-pulse rounded-full bg-slate-100" />
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

export function CategoryGridSkeleton() {
  return (
    <>
      <section className="border-b border-[#e8dfd2] bg-[radial-gradient(circle_at_top_right,rgba(180,140,90,0.12),transparent_34%),#fff]">
        <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-12 lg:px-10">
          <p className="text-xs font-black uppercase tracking-[0.28em] text-[#806f5f]">Categories</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-5xl">Loading categories</h1>
          <div className="mt-4 h-4 max-w-xl animate-pulse rounded-full bg-slate-200" />
        </div>
      </section>
      <section className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 sm:py-10 lg:px-10 lg:py-12">
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="aspect-[4/5] animate-pulse rounded-[1.35rem] border border-slate-200 bg-slate-100 shadow-sm" />
          ))}
        </div>
      </section>
    </>
  );
}
