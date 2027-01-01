import { cssColor, t, tn } from "@shoppilot/shared";
import { Form, Link, useNavigation, useSubmit } from "react-router-dom";
import { useSyncExternalStore, type ReactNode } from "react";
import { PageBanner } from "../PageBanner";
import { FinderLink } from "../FinderLink";
import { ProductCard } from "../ProductCard";
import { getStorefrontStorageItem, setStorefrontStorageItem, type Category, type Product } from "../../lib/storefront";
import { CatalogFilterDrawer } from "./CatalogFilterDrawer";
import type { CatalogFilterOption, CatalogFilterOptions } from "./filters";
import { CatalogLinks, type CatalogLink } from "./CatalogLinks";
import { cleanCatalogParam, listStep, splitChoices, type CatalogParams } from "./query";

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

const sortOptionsForContext = (context: CatalogContext) => (context === "search" ? searchSortOptions : browsingSortOptions);

const formatCount = (total: number) => tn(total, "{n} product", "{n} products");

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

function buildActiveFilters(params: CatalogParams, context: CatalogContext, { names, attributes }: CatalogFilterOptions, activeCategory?: Category) {
  const filters: ActiveFilter[] = [];
  const sortOptions = sortOptionsForContext(context);
  if (params.q) filters.push({ key: "q", label: t("Keyword: {q}", { q: params.q }), value: params.q });
  if (params.category && activeCategory) filters.push({ key: "category", label: t("Category: {name}", { name: activeCategory.name }), value: params.category });
  if (params.minPrice) filters.push({ key: "minPrice", label: t("Min {minPrice}", { minPrice: params.minPrice }), value: params.minPrice });
  if (params.maxPrice) filters.push({ key: "maxPrice", label: t("Max {maxPrice}", { maxPrice: params.maxPrice }), value: params.maxPrice });
  (["size", "color"] as const).forEach((key) => {
    const chosen = splitChoices(params[key]);
    chosen.forEach((value) => filters.push({ key, label: `${t(names?.[key] ?? (key === "size" ? "Size" : "Colour"))}: ${t(value)}`, value, rest: chosen.filter((item) => item !== value).join(",") }));
  });
  if (params.stock === "in") filters.push({ key: "stock", label: t("In stock"), value: "in" });
  if (params.sale === "true") filters.push({ key: "sale", label: t("On sale"), value: "true" });
  if (params.tag) filters.push({ key: "tag", label: t("Tag: {tag}", { tag: t(params.tag) }), value: params.tag });
  const facts = splitChoices(params.attribute, "|");
  facts.forEach((value) => {
    const [key = "", ...answer] = value.split(":");
    filters.push({ key: "attribute", label: `${attributes.find((question) => question.key === key)?.label ?? key.replace(/-/g, " ")}: ${t(answer.join(":"))}`, value, rest: facts.filter((item) => item !== value).join("|") });
  });
  if (params.sort && params.sort !== "relevance" && params.sort !== "featured") filters.push({ key: "sort", label: t(sortOptions.find((option) => option.value === params.sort)?.label ?? params.sort), value: params.sort });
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
  links = [],
  currentLink = "",
  categories,
  filterOptions,
  currency,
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
  /** The other lists, one tap away. */
  links?: CatalogLink[];
  currentLink?: string;
  categories: Category[];
  filterOptions: CatalogFilterOptions;
  currency: string;
  heroImage?: string;
  mobileHeroImage?: string;
  startState?: ReactNode;
  /** A short message above the products. */
  note?: string;
}) {
  const [isLarge, setIsLarge] = useLargePhotos();
  const activeCategory = categories.find((category) => category._id === params.category);
  const activeFilters = buildActiveFilters(params, context, filterOptions, activeCategory);
  const filterCount = activeFilters.filter((filter) => filter.key !== "q").length;
  const parentCrumb = context === "category" ? { label: t("Categories"), to: "/categories" } : null;
  const clearHref = context === "search" && params.q ? `/search?q=${encodeURIComponent(params.q)}` : basePath;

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
          <Form action="/search" className="mt-5 flex w-full max-w-xl">
            <input name="q" type="search" aria-label={t("Search products")} defaultValue={params.q || ""} placeholder={t("Name, colour or category")} className="min-h-[3.25rem] min-w-0 flex-1 rounded-s-control border border-e-0 border-slate-400 bg-white px-4 text-[15px] text-slate-950 outline-none placeholder:text-slate-500 focus:border-slate-950" />
            <button className="btn btn-primary rounded-l-none">{t("Search")}</button>
          </Form>
        ) : null}
      </PageBanner>

      <div className="bg-page pb-14 sm:pb-20">
        {startState ? (
          <div className="mx-auto max-w-[1500px] px-4 pt-6 sm:px-6 sm:pt-10 lg:px-10">{startState}</div>
        ) : (
          <>
            <div className={heroImage && links.length > 2 ? "pt-4 sm:pt-6" : ""}>
              <CatalogLinks links={links} current={currentLink} label={context === "collection" ? t("Collections") : t("Categories")} />
            </div>

            {/* Stays under the header, so a shopper far down the list can still change it. */}
            <div className="sticky top-[var(--header-height,4rem)] z-20 mt-3 border-y border-slate-200 bg-page sm:mt-5">
              <div className="mx-auto flex min-h-[3.25rem] max-w-[1500px] items-center gap-3 px-4 sm:px-6 lg:px-10">
                <CatalogFilterDrawer activeCount={filterCount} clearHref={clearHref}>
                  <CatalogFilterPanel context={context} basePath={basePath} params={params} categories={categories} filterOptions={filterOptions} preserveSearch={context === "search"} />
                </CatalogFilterDrawer>
                <p className="hidden border-s border-slate-200 ps-4 text-sm text-slate-600 sm:block">{formatCount(total)}</p>
                <div className="ms-auto flex min-w-0 items-center gap-1 sm:gap-3">
                  <CatalogSortDropdown context={context} basePath={basePath} params={params} />
                  <PhotoSizeSwitch isLarge={isLarge} onChange={setIsLarge} />
                </div>
              </div>
            </div>

            <section className="mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-10">
              <CatalogActiveFilters basePath={basePath} filters={activeFilters} params={params} preserveSearch={context === "search"} />
              {products.length ? (
                <>
                  {note ? <p role="status" className="mt-5 rounded-control bg-soft px-4 py-3 text-sm text-slate-800">{note}</p> : null}
                  <div className="pt-4 sm:pt-7">
                    <CatalogProductGrid products={products} currency={currency} isLarge={isLarge} isTop={!heroImage} />
                  </div>
                  <ShowMore basePath={basePath} params={params} shown={products.length} total={total} />
                </>
              ) : (
                <CatalogEmptyState term={context === "search" ? params.q : undefined} hasFilters={filterCount > 0} isOnlySale={params.sale === "true" && filterCount === 1} isWholeShop={context === "products"} clearHref={clearHref} />
              )}
              <FinderLink />
            </section>
          </>
        )}
      </div>
    </>
  );
}

const photoSizeKey = "shoppilot_large_photos";
const photoSizeListeners = new Set<() => void>();
const watchPhotoSize = (listener: () => void) => {
  photoSizeListeners.add(listener);
  return () => void photoSizeListeners.delete(listener);
};

/** Many small photos to compare, or fewer large ones to enjoy. Kept for the next list. */
const useLargePhotos = () => {
  const isLarge = useSyncExternalStore(watchPhotoSize, () => getStorefrontStorageItem(photoSizeKey) === "1", () => false);
  const change = (next: boolean) => {
    setStorefrontStorageItem(photoSizeKey, next ? "1" : "");
    photoSizeListeners.forEach((listener) => listener());
  };
  return [isLarge, change] as const;
};

function PhotoSizeSwitch({ isLarge, onChange }: { isLarge: boolean; onChange: (next: boolean) => void }) {
  return (
    <div role="group" aria-label={t("Size of the photos")} className="-me-2 flex shrink-0">
      {[false, true].map((large) => (
        <button key={String(large)} type="button" aria-pressed={isLarge === large} aria-label={large ? t("Large photos") : t("Small photos")} title={large ? t("Large photos") : t("Small photos")} onClick={() => onChange(large)} className="grid h-11 w-9 place-items-center text-slate-400 transition-colors hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 aria-pressed:text-slate-950 sm:w-11">
          <svg aria-hidden="true" viewBox="0 0 20 20" className="h-5 w-5" fill="currentColor">
            {large ? <path d="M3 3h14v14H3z" /> : <path d="M3 3h6v6H3zM11 3h6v6h-6zM3 11h6v6H3zM11 11h6v6h-6z" />}
          </svg>
        </button>
      ))}
    </div>
  );
}

const choiceClass = "inline-flex min-h-11 items-center rounded-control border border-slate-300 bg-white text-sm text-slate-800 transition-colors hover:border-slate-950 peer-checked:border-brand peer-checked:bg-brand peer-checked:text-on-brand peer-focus-visible:ring-2 peer-focus-visible:ring-slate-950 peer-focus-visible:ring-offset-2";
const fieldClass = "min-h-12 w-full min-w-0 rounded-control border border-slate-300 bg-white px-3.5 text-[15px] text-slate-950 outline-none transition-colors placeholder:text-slate-500 focus:border-slate-950";
const tickClass = "flex min-h-11 cursor-pointer items-center gap-3 text-[15px] text-slate-800";

const isChosen = (chosen: string | undefined, value: string) => splitChoices(chosen).some((item) => item.toLowerCase() === value.toLowerCase());

function CatalogFilterPanel({ context, basePath, params, categories, filterOptions, preserveSearch }: { context: CatalogContext; basePath: string; params: CatalogParams; categories: Category[]; filterOptions: CatalogFilterOptions; preserveSearch: boolean }) {
  const defaultSort = context === "search" ? "relevance" : "featured";
  return (
    <Form id="catalog-filters" action={basePath} className="space-y-7">
      {preserveSearch ? <input hidden type="hidden" name="q" value={params.q || ""} /> : null}
      {/* "hidden" twice: the space between the parts counts every other element. */}
      <input hidden type="hidden" name="sort" value={params.sort || defaultSort} />
      {categories.length ? (
        <FilterSection title={t("Category")}>
          <select name="category" aria-label={t("Category")} defaultValue={params.category || ""} className={fieldClass}>
            <option value="">{t("All categories")}</option>
            {categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}
          </select>
        </FilterSection>
      ) : null}

      {filterOptions.sizes.length ? (
        <FilterSection title={filterOptions.names?.size ?? t("Size")}>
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
        <FilterSection title={t(filterOptions.names?.color ?? "Colour")}>
          <div className="flex flex-wrap gap-2">
            {filterOptions.colors.map((color) => {
              const swatch = color.hex || cssColor(color.label);
              return (
                <label key={color.label} className="cursor-pointer">
                  <input type="checkbox" name="color" value={color.label} defaultChecked={isChosen(params.color, color.label)} className="peer sr-only" />
                  <span className={`${choiceClass} gap-2 px-3.5`}>
                    {swatch ? <span aria-hidden="true" className="h-4 w-4 rounded-full ring-1 ring-slate-400" style={{ background: swatch }} /> : null}
                    {t(color.label)}
                  </span>
                </label>
              );
            })}
          </div>
        </FilterSection>
      ) : null}

      {filterOptions.attributes.map(({ key, label, values }) => (
        <FilterSection key={key} title={label}>
          <div className="flex flex-wrap gap-2">
            {values.map((value) => (
              <label key={value} className="cursor-pointer">
                <input type="checkbox" name="attribute" value={`${key}:${value}`} defaultChecked={splitChoices(params.attribute, "|").some((item) => item.toLowerCase() === `${key}:${value}`.toLowerCase())} className="peer sr-only" />
                <span className={`${choiceClass} px-3.5 py-1.5`}>{t(value)}</span>
              </label>
            ))}
          </div>
        </FilterSection>
      ))}

      <FilterSection title={t("Price")}>
        <div className="grid grid-cols-2 gap-2">
          <input name="minPrice" aria-label={t("Minimum price")} inputMode="numeric" type="number" min="0" defaultValue={params.minPrice || ""} placeholder={filterOptions.price ? t("From {amount}", { amount: Math.floor(filterOptions.price.min) }) : t("Min")} className={fieldClass} />
          <input name="maxPrice" aria-label={t("Maximum price")} inputMode="numeric" type="number" min="0" defaultValue={params.maxPrice || ""} placeholder={filterOptions.price ? t("To {amount}", { amount: Math.ceil(filterOptions.price.max) }) : t("Max")} className={fieldClass} />
        </div>
      </FilterSection>

      <FilterSection title={t("Show")}>
        <label className={tickClass}>
          <input name="stock" type="checkbox" value="in" defaultChecked={params.stock === "in"} className="h-[18px] w-[18px] accent-brand-ink" />
          {t("In stock only")}
        </label>
        {filterOptions.hasSale || params.sale === "true" ? (
          <label className={tickClass}>
            <input name="sale" type="checkbox" value="true" defaultChecked={params.sale === "true"} className="h-[18px] w-[18px] accent-brand-ink" />
            {t("On sale only")}
          </label>
        ) : null}
      </FilterSection>

      {filterOptions.tags.length ? (
        <FilterSection title={t("Tags")}>
          <select name="tag" aria-label={t("Tag")} defaultValue={params.tag || ""} className={fieldClass}>
            <option value="">{t("Any")}</option>
            {filterOptions.tags.map((tag) => <option key={tag.value} value={tag.value}>{t(tag.label)}</option>)}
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
    <Form action={basePath} preventScrollReset className="min-w-0">
      {(["q", "category", "minPrice", "maxPrice", "stock", "sale", "size", "color", "tag", "attribute"] as (keyof CatalogParams)[]).map((key) => (
        params[key] ? <input key={key} type="hidden" name={key} value={params[key]} /> : null
      ))}
      <label className="sr-only" htmlFor="catalog-sort">{t("Sort products")}</label>
      <select id="catalog-sort" name="sort" key={params.sort || defaultSort} defaultValue={params.sort || defaultSort} onChange={(event) => submit(event.currentTarget.form)} className="min-h-11 w-full min-w-0 cursor-pointer rounded-control border-0 bg-transparent ps-2 pe-1 text-end text-sm text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-slate-950">
        {options.map((option) => <option key={option.value} value={option.value}>{t(option.label)}</option>)}
      </select>
    </Form>
  );
}

function CatalogActiveFilters({ basePath, filters, params, preserveSearch }: { basePath: string; filters: ActiveFilter[]; params: CatalogParams; preserveSearch: boolean }) {
  if (!filters.length) return null;
  return (
    <ul aria-label={t("Chosen filters")} className="flex flex-wrap items-center gap-2 pt-4">
      {filters.map((filter) => (
        <li key={`${filter.key}-${filter.value}`}>
          <Link to={pageHref(basePath, params, { [filter.key]: filter.rest ?? "", show: "" }, preserveSearch ? ["q"] : [])} aria-label={t("Remove {label}", { label: filter.label })} className="inline-flex min-h-9 items-center gap-2 rounded-control bg-soft px-3 text-[13px] text-slate-800 transition-colors hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">
            {filter.label}
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </Link>
        </li>
      ))}
      <li><Link to={preserveSearch && params.q ? `${basePath}?q=${encodeURIComponent(params.q)}` : basePath} className="link-quiet px-2 underline">{t("Clear all")}</Link></li>
    </ul>
  );
}

/** `isTop`: nothing larger stands above it, so its first photos are the main ones of the page. */
function CatalogProductGrid({ products, currency, isLarge, isTop }: { products: Product[]; currency: string; isLarge: boolean; isTop: boolean }) {
  return (
    <section aria-labelledby="catalog-products" className={`grid gap-x-3 gap-y-7 sm:gap-x-5 sm:gap-y-10 ${isLarge ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3" : "grid-cols-2 md:grid-cols-3 xl:grid-cols-4"}`}>
      <h2 id="catalog-products" className="sr-only">{t("Products")}</h2>
      {products.map((product, index) => (
        <ProductCard key={product._id} product={product} currency={currency} isFirst={isTop && index < 4} />
      ))}
    </section>
  );
}

/** A real link, so it also works before the script is there, and search engines find every product. */
function ShowMore({ basePath, params, shown, total }: { basePath: string; params: CatalogParams; shown: number; total: number }) {
  const isLoading = useNavigation().state === "loading";
  if (total <= listStep) return null;
  return (
    <div className="mx-auto mt-12 max-w-xs text-center sm:mt-16">
      <p className="text-sm text-slate-600">{t("You have seen {count} of {total} products", { count: Math.min(shown, total), total })}</p>
      <div aria-hidden="true" className="mt-3 h-0.5 bg-slate-200">
        <div className="h-full bg-brand transition-[width] duration-500" style={{ width: `${Math.min(100, (shown / total) * 100)}%` }} />
      </div>
      {shown < total ? (
        <Link to={pageHref(basePath, params, { show: String(shown + listStep) })} replace preventScrollReset aria-disabled={isLoading} className="btn btn-outline mt-6 w-full">{isLoading ? t("Loading…") : t("Show more")}</Link>
      ) : null}
    </div>
  );
}

/** Says why nothing is shown, and offers only the ways out that help. */
function CatalogEmptyState({ term, hasFilters, isOnlySale, isWholeShop, clearHref }: { term?: string; hasFilters: boolean; isOnlySale: boolean; isWholeShop: boolean; clearHref: string }) {
  const [title, description] = isOnlySale
    ? [t("Nothing is on sale right now"), t("Please look again soon, or see everything we have.")]
    : hasFilters
      ? [t("Nothing matches these filters"), t("Remove a filter, or look at all products.")]
      : term
        ? [t("No results for \"{term}\"", { term }), t("Try another word, or look at all products.")]
        : [t("New pieces are on their way"), t("There is nothing here yet. Please look again soon.")];
  const isEmptyShop = isWholeShop && !hasFilters;

  return (
    <div className="mx-auto max-w-md py-16 text-center sm:py-24">
      <h2 className="heading text-2xl text-slate-950 sm:text-3xl">{title}</h2>
      <p className="mt-3 text-[15px] leading-6 text-slate-600">{description}</p>
      <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
        {hasFilters ? <Link to={clearHref} className="btn btn-outline">{t("Clear filters")}</Link> : null}
        {hasFilters && clearHref === "/products" ? null : <Link to={isEmptyShop ? "/" : "/products"} className="btn btn-primary">{isEmptyShop ? t("Go to the home page") : t("See all products")}</Link>}
      </div>
    </div>
  );
}

function FilterSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="caps mb-3 text-slate-950">{title}</h2>
      {children}
    </section>
  );
}
