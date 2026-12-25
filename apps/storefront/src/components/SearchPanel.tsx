import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { fetchStorefrontApi, formatMoney, getStorefrontStorageItem, loadStorefrontApi, productImage, setStorefrontStorageItem, useStoreCurrency, type Category, type ProductListResponse } from "../lib/storefront";
import { useDialogFocus } from "../lib/useDialogFocus";
import { openSearchEvent } from "./searchPanelEvents";
import { StorePhoto } from "./StorePhoto";

const recentKey = "shoppilot_recent_searches";
const maxRecent = 5;
const shownProducts = 6;
const typingPauseMs = 250;
const chipClass = "inline-flex min-h-11 items-center rounded-full border border-slate-300 bg-white px-5 text-sm font-medium text-slate-800 transition hover:border-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950";

const readRecent = (): string[] => {
  try {
    const value: unknown = JSON.parse(getStorefrontStorageItem(recentKey) || "[]");
    return Array.isArray(value) ? value.filter((term): term is string => typeof term === "string").slice(0, maxRecent) : [];
  } catch {
    return [];
  }
};

const writeRecent = (terms: string[]) => {
  try {
    setStorefrontStorageItem(recentKey, JSON.stringify(terms));
  } catch {
    // Storage can be full or blocked; searching works without it.
  }
};

const searchHref = (term: string) => `/search?q=${encodeURIComponent(term)}`;

type Results = { term: string; data: ProductListResponse | null };

/** Search over the current page: shows matching products while the shopper is still typing. */
export function SearchPanel() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [results, setResults] = useState<Results | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const currency = useStoreCurrency();
  const navigate = useNavigate();
  const location = useLocation();
  const term = text.trim();

  useEffect(() => {
    const show = () => {
      setText("");
      setResults(null);
      setRecent(readRecent());
      setOpen(true);
      void fetchStorefrontApi<{ items: Category[] }>("/api/categories?page=1&limit=8&isActive=true", { items: [] }).then((data) => setCategories(data.items));
    };
    window.addEventListener(openSearchEvent, show);
    return () => window.removeEventListener(openSearchEvent, show);
  }, []);

  useEffect(() => setOpen(false), [location]);

  useDialogFocus(open, panelRef, inputRef, () => setOpen(false));

  useEffect(() => {
    if (!open || term.length < 2) {
      setResults(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      const query = new URLSearchParams({ page: "1", limit: String(shownProducts), isActive: "true", search: term });
      loadStorefrontApi<ProductListResponse | null>(`/api/products?${query.toString()}`, null)
        .catch(() => null)
        .then((data) => {
          if (!cancelled) setResults({ term, data });
        });
    }, typingPauseMs);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, term]);

  if (!open) return null;

  const remember = () => {
    if (term) writeRecent([term, ...readRecent().filter((item) => item.toLowerCase() !== term.toLowerCase())].slice(0, maxRecent));
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!term) return;
    remember();
    setOpen(false);
    void navigate(searchHref(term));
  };

  const isTyping = term.length >= 2;
  // The last results stay while the next ones load, so the list does not flash on every letter.
  const products = isTyping ? (results?.data?.items ?? []) : [];
  const total = results?.data?.pagination.total ?? 0;
  const isCurrent = results?.term === term;
  const status = !isTyping
    ? ""
    : !isCurrent
      ? "Searching…"
      : !results.data
        ? "Search is not available right now. Please try again."
        : !total
          ? `Nothing found for “${term}”. Try another word.`
          : results.data.closestMatches
            ? `Nothing matches all of “${term}”. These are the closest products.`
            : `${total} ${total === 1 ? "product" : "products"} found`;

  return (
    <div className="fixed inset-0 z-[60]">
      <div aria-hidden="true" className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-label="Search" className="search-panel absolute inset-x-0 top-0 flex h-dvh flex-col bg-white text-slate-950 md:h-auto md:max-h-[85vh]">
        <form role="search" onSubmit={submit} className="shrink-0 border-b border-slate-200 transition-colors focus-within:border-slate-950">
          <div className="mx-auto flex max-w-[1200px] items-center gap-2 px-4 py-3 sm:px-6 md:py-5">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-slate-500" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              ref={inputRef}
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              maxLength={100}
              aria-label="Search products"
              placeholder="What are you looking for?"
              value={text}
              onChange={(event) => setText(event.target.value)}
              className="min-h-12 min-w-0 flex-1 bg-transparent px-2 text-base outline-none placeholder:text-slate-500 md:text-xl [&::-webkit-search-cancel-button]:hidden"
            />
            {text ? (
              <button type="button" onClick={() => { setText(""); inputRef.current?.focus(); }} className="min-h-11 rounded-full px-3 text-sm font-medium text-slate-600 underline underline-offset-4 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">
                Clear
              </button>
            ) : null}
            <button type="button" aria-label="Close search" onClick={() => setOpen(false)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-2xl leading-none transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">
              ×
            </button>
          </div>
        </form>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto max-w-[1200px] px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-4 sm:px-6 md:pt-6">
            <p role="status" className={isTyping ? "text-sm text-slate-600" : "sr-only"}>{status}</p>

            {products.length ? (
              <>
                <ul className={`mt-3 divide-y divide-slate-100 transition-opacity md:grid md:grid-cols-6 md:gap-4 md:divide-y-0 ${isCurrent ? "" : "opacity-60"}`}>
                  {products.map((product) => (
                    <li key={product._id}>
                      <Link to={`/products/${product.slug}`} onClick={remember} className="group flex items-center gap-4 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 md:block md:py-0">
                        <StorePhoto src={productImage(product)} widths={[160, 320]} defaultWidth={160} sizes="(min-width: 768px) 180px, 64px" alt="" className="h-20 w-16 shrink-0 rounded-sm bg-slate-100 object-cover md:aspect-[3/4] md:h-auto md:w-full" />
                        <span className="min-w-0 flex-1 md:mt-2 md:block">
                          <span className="line-clamp-2 text-sm font-medium group-hover:underline group-hover:underline-offset-4">{product.name}</span>
                          <span className="mt-1 flex flex-wrap gap-x-2 text-sm">
                            <span className={product.discountPrice != null ? "font-semibold text-red-700" : "font-semibold"}>{formatMoney(product.discountPrice ?? product.price, currency)}</span>
                            {product.discountPrice != null ? <s className="text-slate-500">{formatMoney(product.price, currency)}</s> : null}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                {isCurrent && total > products.length ? (
                  <Link to={searchHref(term)} onClick={remember} className="mt-5 flex min-h-12 items-center justify-center rounded-full bg-brand px-6 text-sm font-bold text-on-brand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/20 md:mx-auto md:w-fit">
                    View all {total} products
                  </Link>
                ) : null}
              </>
            ) : null}

            {!isTyping && recent.length ? (
              <section aria-labelledby="recent-searches" className="mb-7">
                <div className="flex items-center justify-between">
                  <h2 id="recent-searches" className="text-sm font-semibold">Recent searches</h2>
                  <button type="button" onClick={() => { writeRecent([]); setRecent([]); inputRef.current?.focus(); }} className="min-h-11 text-sm text-slate-600 underline underline-offset-4 hover:text-slate-950">Clear</button>
                </div>
                <ul className="mt-1 flex flex-wrap gap-2">
                  {recent.map((item) => (
                    <li key={item}><button type="button" onClick={() => { setText(item); inputRef.current?.focus(); }} className={chipClass}>{item}</button></li>
                  ))}
                </ul>
              </section>
            ) : null}

            {categories.length && (!isTyping || (isCurrent && !products.length)) ? (
              <section aria-labelledby="search-categories" className={isTyping ? "mt-6" : ""}>
                <h2 id="search-categories" className="text-sm font-semibold">Shop by category</h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {categories.map((category) => (
                    <li key={category._id}><Link to={`/categories/${category.slug}`} className={chipClass}>{category.name}</Link></li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
