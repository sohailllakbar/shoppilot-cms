import { Form, Link } from "react-router-dom";
import type { ReactNode } from "react";
import { ProductCard } from "../ProductCard";
import type { Category, Product } from "../../lib/storefront";
import { CatalogFilterDrawer } from "./CatalogFilterDrawer";

export type CatalogParams = {
  q?: string;
  page?: string;
  category?: string;
  minPrice?: string;
  maxPrice?: string;
  stock?: string;
  tag?: string;
  attribute?: string;
  sort?: string;
};

export type CatalogFilterOption = {
  label: string;
  value: string;
};

export type CatalogFilterOptions = {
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
  Boolean(params.category || params.minPrice || params.maxPrice || params.stock || params.tag || params.attribute || (params.sort && params.sort !== "relevance" && params.sort !== "featured"));

export const buildCatalogFilterOptions = (products: Product[]): CatalogFilterOptions => {
  const tags = new Set<string>();
  const attributes = new Map<string, CatalogFilterOption>();

  products.forEach((product) => {
    product.tags?.forEach((tag) => {
      if (tag.trim()) tags.add(tag.trim());
    });
    product.attributes?.forEach((attribute) => {
      if (!attribute.showOnStorefront) return;
      const values = Array.isArray(attribute.value) ? attribute.value : attribute.value !== null && attribute.value !== undefined ? [String(attribute.value)] : [];
      values.slice(0, 6).forEach((value) => {
        const cleaned = String(value).trim();
        if (!cleaned) return;
        const key = `${attribute.key}:${cleaned}`;
        attributes.set(key, { value: key, label: `${attribute.label}: ${cleaned}` });
      });
    });
  });

  return {
    tags: [...tags].sort((left, right) => left.localeCompare(right)).slice(0, 16).map((tag) => ({ label: tag, value: tag })),
    attributes: [...attributes.values()].slice(0, 16)
  };
};

export const buildProductCatalogQuery = (params: CatalogParams, page: number, limit = 12) => {
  const query = new URLSearchParams({ page: String(page), limit: String(limit), isActive: "true" });
  const q = cleanCatalogParam(params.q);
  if (q) query.set("search", q);
  if (params.category) query.set("category", params.category);
  if (params.minPrice) query.set("minPrice", params.minPrice);
  if (params.maxPrice) query.set("maxPrice", params.maxPrice);
  if (params.stock === "in") query.set("inStockOnly", "true");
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

function buildActiveFilters(params: CatalogParams, context: CatalogContext, activeCategory?: Category) {
  const filters: { key: keyof CatalogParams; label: string; value: string }[] = [];
  const sortOptions = sortOptionsForContext(context);
  if (params.q) filters.push({ key: "q", label: `Keyword: ${params.q}`, value: params.q });
  if (params.category && activeCategory) filters.push({ key: "category", label: `Category: ${activeCategory.name}`, value: params.category });
  if (params.minPrice) filters.push({ key: "minPrice", label: `Min ${params.minPrice}`, value: params.minPrice });
  if (params.maxPrice) filters.push({ key: "maxPrice", label: `Max ${params.maxPrice}`, value: params.maxPrice });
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
  heroMedia,
  startState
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
  heroMedia?: ReactNode;
  startState?: ReactNode;
}) {
  const activeCategory = categories.find((category) => category._id === params.category);
  const activeFilters = buildActiveFilters(params, context, activeCategory);
  const filterCount = activeFilters.filter((filter) => filter.key !== "q").length;
  const hasProducts = products.length > 0;

  return (
    <>
      <section className="border-b border-[#e8dfd2] bg-[radial-gradient(circle_at_top_right,rgba(180,140,90,0.12),transparent_34%),#fff]">
        <div className="mx-auto max-w-[1500px] px-4 py-10 sm:px-6 sm:py-12 lg:px-10 lg:py-14">
          <p className="text-xs font-black uppercase tracking-[0.28em] text-[#806f5f]">{label}</p>
          <div className="mt-4 grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(360px,460px)] lg:items-end">
            <div>
              <h1 className="text-4xl font-semibold tracking-[-0.035em] text-slate-950 sm:text-5xl">{title}</h1>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">{description}</p>
            </div>
            {context === "search" ? (
              <Form action="/search" className="rounded-3xl border border-[#e8dfd2] bg-[#fbfaf8] p-2 shadow-[0_18px_45px_rgba(69,48,27,0.08)]">
                <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <input name="q" defaultValue={params.q || ""} placeholder="Search bags, dresses, shoes, SKU..." className="min-h-12 min-w-0 rounded-2xl border border-transparent bg-white px-4 text-sm font-medium outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10" />
                  <button className="min-h-12 rounded-2xl bg-slate-950 px-6 text-sm font-bold text-white shadow-lg transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">Search</button>
                </div>
              </Form>
            ) : heroMedia}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 sm:py-10 lg:px-10 lg:py-12">
        {startState ?? (
          <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-8">
            <aside className="hidden lg:block">
              <div className="sticky top-24">
                <CatalogFilterPanel context={context} basePath={basePath} params={params} categories={categories} filterOptions={filterOptions} preserveSearch={context === "search"} />
              </div>
            </aside>

            <div className="min-w-0 space-y-5">
              <CatalogToolbar
                basePath={basePath}
                params={params}
                total={total}
                hasProducts={hasProducts}
                activeFilters={activeFilters}
                filterCount={filterCount}
                categories={categories}
                filterOptions={filterOptions}
                preserveSearch={context === "search"}
                context={context}
              />

              {hasProducts ? (
                <>
                  <CatalogProductGrid products={products} currency={currency} />
                  {totalPages > 1 ? <CatalogPagination basePath={basePath} params={params} page={page} totalPages={totalPages} /> : null}
                </>
              ) : (
                <CatalogEmptyState title={emptyTitle} description={emptyDescription} clearHref={context === "search" && params.q ? `/search?q=${encodeURIComponent(params.q)}` : basePath} />
              )}
            </div>
          </div>
        )}
      </section>
    </>
  );
}

function CatalogToolbar({
  basePath,
  params,
  total,
  hasProducts,
  activeFilters,
  filterCount,
  categories,
  filterOptions,
  preserveSearch,
  context
}: {
  basePath: string;
  params: CatalogParams;
  total: number;
  hasProducts: boolean;
  activeFilters: { key: keyof CatalogParams; label: string; value: string }[];
  filterCount: number;
  categories: Category[];
  filterOptions: CatalogFilterOptions;
  preserveSearch: boolean;
  context: CatalogContext;
}) {
  return (
    <div className="rounded-3xl border border-[#e8dfd2] bg-white p-5 shadow-[0_14px_40px_rgba(69,48,27,0.07)] sm:p-6">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <p className="text-sm font-bold text-slate-950">{formatCount(total)}</p>
          <p className="mt-1 text-sm text-slate-500">{hasProducts ? "Refine, sort, or open a product to continue shopping." : "Try a broader keyword or remove one filter."}</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center xl:flex">
          <CatalogFilterDrawer activeCount={filterCount}>
            <CatalogFilterPanel context={context} basePath={basePath} params={params} categories={categories} filterOptions={filterOptions} preserveSearch={preserveSearch} />
          </CatalogFilterDrawer>
          <CatalogSortDropdown context={context} basePath={basePath} params={params} />
        </div>
      </div>
      <CatalogActiveFilters basePath={basePath} filters={activeFilters} params={params} preserveSearch={preserveSearch} />
    </div>
  );
}

function CatalogFilterPanel({ context, basePath, params, categories, filterOptions, preserveSearch }: { context: CatalogContext; basePath: string; params: CatalogParams; categories: Category[]; filterOptions: CatalogFilterOptions; preserveSearch: boolean }) {
  const defaultSort = context === "search" ? "relevance" : "featured";
  return (
    <Form action={basePath} className="space-y-5 rounded-3xl border border-[#e8dfd2] bg-white p-5 shadow-[0_14px_40px_rgba(69,48,27,0.07)]">
      {preserveSearch ? <input type="hidden" name="q" value={params.q || ""} /> : null}
      <input type="hidden" name="sort" value={params.sort || defaultSort} />
      {categories.length ? (
        <FilterSection title="Category">
          <select name="category" defaultValue={params.category || ""} className="min-h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 text-sm font-semibold outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10">
            <option value="">All categories</option>
            {categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}
          </select>
        </FilterSection>
      ) : null}

      <FilterSection title="Price range">
        <div className="grid grid-cols-2 gap-2">
          <input name="minPrice" type="number" min="0" defaultValue={params.minPrice || ""} placeholder="Min" className="min-h-12 min-w-0 rounded-2xl border border-slate-300 bg-white px-4 text-sm outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10" />
          <input name="maxPrice" type="number" min="0" defaultValue={params.maxPrice || ""} placeholder="Max" className="min-h-12 min-w-0 rounded-2xl border border-slate-300 bg-white px-4 text-sm outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10" />
        </div>
      </FilterSection>

      <FilterSection title="Availability">
        <label className="flex min-h-12 items-center gap-3 rounded-2xl border border-slate-200 bg-[#fbfaf8] px-4 py-3 text-sm font-semibold text-slate-700">
          <input name="stock" type="checkbox" value="in" defaultChecked={params.stock === "in"} className="h-4 w-4 accent-slate-950" />
          In stock only
        </label>
      </FilterSection>

      {filterOptions.tags.length ? (
        <FilterSection title="Tags">
          <select name="tag" defaultValue={params.tag || ""} className="min-h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 text-sm font-semibold outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10">
            <option value="">Any tag</option>
            {filterOptions.tags.map((tag) => <option key={tag.value} value={tag.value}>{tag.label}</option>)}
          </select>
        </FilterSection>
      ) : null}

      {filterOptions.attributes.length ? (
        <FilterSection title="Attributes">
          <select name="attribute" defaultValue={params.attribute || ""} className="min-h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 text-sm font-semibold outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10">
            <option value="">Any attribute</option>
            {filterOptions.attributes.map((attribute) => <option key={attribute.value} value={attribute.value}>{attribute.label}</option>)}
          </select>
        </FilterSection>
      ) : null}

      <div className="grid gap-2">
        <button className="min-h-12 rounded-2xl bg-slate-950 text-sm font-bold text-white shadow-lg transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">Apply filters</button>
        <Link to={preserveSearch && params.q ? `${basePath}?q=${encodeURIComponent(params.q)}` : basePath} className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-slate-300 px-4 py-3 text-center text-sm font-bold text-slate-700 transition hover:border-slate-950 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">Clear all</Link>
      </div>
    </Form>
  );
}

function CatalogSortDropdown({ context, basePath, params }: { context: CatalogContext; basePath: string; params: CatalogParams }) {
  const options = sortOptionsForContext(context);
  const defaultSort = context === "search" ? "relevance" : "featured";
  return (
    <Form action={basePath} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:w-auto">
      {(["q", "category", "minPrice", "maxPrice", "stock", "tag", "attribute"] as (keyof CatalogParams)[]).map((key) => (
        params[key] ? <input key={key} type="hidden" name={key} value={params[key]} /> : null
      ))}
      <label className="sr-only" htmlFor="catalog-sort">Sort products</label>
      <select id="catalog-sort" name="sort" defaultValue={params.sort || defaultSort} className="min-h-11 min-w-0 w-full rounded-2xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10 sm:min-w-[200px]">
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <button className="min-h-11 rounded-2xl bg-slate-950 px-5 text-sm font-bold text-white transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">Sort</button>
    </Form>
  );
}

function CatalogActiveFilters({ basePath, filters, params, preserveSearch }: { basePath: string; filters: { key: keyof CatalogParams; label: string; value: string }[]; params: CatalogParams; preserveSearch: boolean }) {
  if (!filters.length) return null;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-4">
      {filters.map((filter) => (
        <Link key={`${filter.key}-${filter.value}`} to={pageHref(basePath, params, { [filter.key]: "", page: "" }, preserveSearch ? ["q"] : [])} className="rounded-full border border-[#e8dfd2] bg-[#fbfaf8] px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">
          {filter.label} <span aria-hidden="true">x</span>
        </Link>
      ))}
      <Link to={preserveSearch && params.q ? `${basePath}?q=${encodeURIComponent(params.q)}` : basePath} className="rounded-full px-3 py-2 text-xs font-bold text-slate-500 underline">Clear all</Link>
    </div>
  );
}

function CatalogProductGrid({ products, currency }: { products: Product[]; currency: string }) {
  return (
    <div className="grid grid-cols-1 gap-x-4 gap-y-8 min-[430px]:grid-cols-2 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-3 2xl:grid-cols-4 2xl:gap-x-6">
      {products.map((product) => (
        <ProductCard key={product._id} product={product} currency={currency} compact showDescription={false} showCategory showStock={false} showSwatches />
      ))}
    </div>
  );
}

function CatalogPagination({ basePath, params, page, totalPages }: { basePath: string; params: CatalogParams; page: number; totalPages: number }) {
  return (
    <div className="flex flex-col gap-4 rounded-3xl border border-[#e8dfd2] bg-white p-5 shadow-[0_14px_40px_rgba(69,48,27,0.07)] sm:flex-row sm:items-center sm:justify-between">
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
        <Link to="/products" className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">Browse catalog</Link>
      </div>
    </div>
  );
}

function FilterSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-slate-500">{title}</h3>
      {children}
    </section>
  );
}

export function CatalogSkeleton({ label = "Catalog", title = "Loading catalog" }: { label?: string; title?: string }) {
  return (
    <>
      <section className="border-b border-[#e8dfd2] bg-[radial-gradient(circle_at_top_right,rgba(180,140,90,0.12),transparent_34%),#fff]">
        <div className="mx-auto max-w-[1500px] px-4 py-10 sm:px-6 sm:py-12 lg:px-10 lg:py-14">
          <p className="text-xs font-black uppercase tracking-[0.28em] text-[#806f5f]">{label}</p>
          <div className="mt-4 grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(360px,460px)] lg:items-end">
            <div>
              <h1 className="text-4xl font-semibold tracking-[-0.035em] text-slate-950 sm:text-5xl">{title}</h1>
              <div className="mt-4 h-4 max-w-xl animate-pulse rounded-full bg-slate-200" />
            </div>
            <div className="hidden h-28 animate-pulse rounded-2xl bg-slate-100 lg:block" />
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 sm:py-10 lg:px-10 lg:py-12">
        <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-8">
          <aside className="hidden lg:block">
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              {[0, 1, 2, 3].map((item) => <div key={item} className="h-12 animate-pulse rounded-xl bg-slate-100" />)}
            </div>
          </aside>
          <div className="min-w-0 space-y-5">
            <div className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white shadow-sm" />
            <div className="grid grid-cols-1 gap-x-4 gap-y-8 min-[430px]:grid-cols-2 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-3 2xl:grid-cols-4 2xl:gap-x-6">
              {Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className="space-y-3">
                  <div className="aspect-[4/5] animate-pulse rounded-2xl bg-slate-100" />
                  <div className="h-4 animate-pulse rounded-full bg-slate-200" />
                  <div className="h-4 w-2/3 animate-pulse rounded-full bg-slate-100" />
                </div>
              ))}
            </div>
          </div>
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
        <div className="grid grid-cols-1 gap-5 min-[430px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="aspect-[4/5] animate-pulse rounded-[1.35rem] border border-slate-200 bg-slate-100 shadow-sm" />
          ))}
        </div>
      </section>
    </>
  );
}
