"use client";

import { emptyLink, hrefForLink, linkProblem, type HeroLink, type HeroLinkType } from "@shoppilot/shared";
import { Check, Loader2, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "../../lib/api";
import { Notice, SelectInput, TextInput, inputClass } from "./controls";

type Option = { value: string; label: string };

const builtInPages: Option[] = [
  { value: "/", label: "Home" },
  { value: "/products", label: "All products" },
  { value: "/products?sale=true", label: "Sale: everything with a lower price" },
  { value: "/products?sort=newest", label: "Newest products first" },
  { value: "/categories", label: "All categories" },
  { value: "/sets", label: "Sets: products that cost less together" },
  { value: "/finder", label: "Find the right one: your questions" },
  { value: "/reviews", label: "Customer reviews" },
  { value: "/faqs", label: "FAQs" },
  { value: "/journal", label: "Journal: all your articles" },
  { value: "/contact", label: "Contact" },
  { value: "/delivery", label: "Delivery: prices and how to pay" },
  { value: "/track-order", label: "Track your order" },
  { value: "/gift-card", label: "Gift card: what is left" },
  { value: "/cart", label: "Cart" },
  { value: "/wishlist", label: "Wishlist" },
  { value: "/account", label: "Account" }
];

const typeOptions: Array<{ value: HeroLinkType; label: string }> = [
  { value: "page", label: "Website page" },
  { value: "product", label: "Product" },
  { value: "collection", label: "Collection" },
  { value: "category", label: "Category" },
  { value: "custom", label: "Custom web address" },
  { value: "anchor", label: "Section on this page" },
  { value: "none", label: "No link" }
];

type Named = { slug?: string; name?: string; title?: string };
const toOptions = (items: Named[] | undefined): Option[] =>
  (items ?? []).filter((item) => item.slug).map((item) => ({ value: item.slug as string, label: item.name || item.title || (item.slug as string) }));

type Kind = "page" | "article" | "product" | "collection" | "category";

// How many of each kind are loaded up front. A store with more than this
// reaches the rest through a server-side search (see Chooser), so nothing is out
// of reach just because it sits past the first page.
const preloadLimit = 100;
const searchLimit = 20;

const searchParam = (search?: string) => (search ? `&search=${encodeURIComponent(search)}` : "");

const fetchers: Record<Kind, (limit: number, search?: string) => Promise<Named[]>> = {
  page: async (limit) => (await apiFetch<{ pages: Named[] }>(`/api/pages?page=1&limit=${limit}&status=published`)).data?.pages ?? [],
  // Kept as an address, because articles stand in a folder of their own.
  article: async (limit) => ((await apiFetch<{ articles: Named[] }>(`/api/articles?page=1&limit=${limit}&status=published`)).data?.articles ?? []).map((article) => ({ ...article, slug: article.slug && `/journal/${article.slug}` })),
  product: async (limit, search) => (await apiFetch<{ items: Named[] }>(`/api/products?page=1&limit=${limit}&isActive=true${searchParam(search)}`)).data?.items ?? [],
  collection: async (limit, search) => (await apiFetch<{ collections: Named[] }>(`/api/collections?page=1&limit=${limit}&isActive=true${searchParam(search)}`)).data?.collections ?? [],
  category: async (limit, search) => (await apiFetch<{ items: Named[] }>(`/api/categories?page=1&limit=${limit}${searchParam(search)}`)).data?.items ?? []
};

type Lookup = {
  options: Option[];
  /** False when the store has more than were loaded, so typing has to ask the server. */
  complete: boolean;
};

// One fetch per kind per editing session; the lists are reused by every button.
const cache = new Map<Kind, Promise<Lookup>>();
const load = (kind: Kind) => {
  const hit = cache.get(kind);
  if (hit) return hit;
  const request = fetchers[kind](preloadLimit)
    .then((items): Lookup => ({ options: toOptions(items), complete: items.length < preloadLimit }))
    .catch((error) => {
      cache.delete(kind);
      throw error;
    });
  cache.set(kind, request);
  return request;
};

const kindNouns = { page: "pages", article: "articles", product: "products", collection: "collections", category: "categories" } as const;

function Chooser({ kind, value, label, onPick }: { kind: Kind; value: string; label: string; onPick: (option: Option) => void }) {
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [isChanging, setIsChanging] = useState(false);
  // The server's answer to one specific search. `options: null` means that
  // search failed, and the list that was already loaded is used instead.
  const [serverResult, setServerResult] = useState<{ query: string; options: Option[] | null } | null>(null);

  useEffect(() => {
    let cancelled = false;
    load(kind)
      .then((result) => !cancelled && setLookup(result))
      .catch(() => !cancelled && setError(`Your ${kindNouns[kind]} could not load.`));
    return () => {
      cancelled = true;
    };
  }, [kind]);

  const needle = query.trim();
  // Only a store with more than the preloaded list needs the server to search.
  const needsServerSearch = Boolean(lookup && !lookup.complete && needle);

  useEffect(() => {
    if (!needsServerSearch) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      fetchers[kind](searchLimit, needle)
        .then((items) => !cancelled && setServerResult({ query: needle, options: toOptions(items) }))
        .catch(() => !cancelled && setServerResult({ query: needle, options: null }));
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [kind, needle, needsServerSearch]);

  const answer = needsServerSearch && serverResult?.query === needle ? serverResult : null;
  const searching = needsServerSearch && !answer;
  const options = lookup?.options ?? null;

  // While the server is still answering, the already-loaded list filters
  // instantly; the server's results replace it when they arrive.
  const matches = useMemo(() => {
    if (answer?.options) return answer.options.slice(0, 8);
    const lower = needle.toLowerCase();
    return (options ?? []).filter((option) => !lower || option.label.toLowerCase().includes(lower)).slice(0, 8);
  }, [options, needle, answer]);

  if (error) return <Notice tone="error">{error} You can still use a custom web address.</Notice>;
  if (!options) {
    return (
      <p className="flex items-center gap-2 text-xs text-zinc-500" role="status">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading your {kindNouns[kind]}…
      </p>
    );
  }

  // Once something is chosen, the list only takes up room.
  if (value && !isChanging) {
    return (
      <div className="flex min-h-11 items-center justify-between gap-2 rounded-md border border-emerald-500/40 bg-emerald-500/10 py-0.5 pl-3 pr-1 text-sm text-emerald-100">
        <span className="flex min-w-0 items-center gap-2">
          <Check className="h-4 w-4 shrink-0" />
          <span className="truncate">{label || value}</span>
        </span>
        <button type="button" onClick={() => setIsChanging(true)} className="min-h-10 shrink-0 rounded px-3 font-semibold underline underline-offset-4 hover:bg-emerald-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">Change</button>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={`Search your ${kindNouns[kind]}…`}
          aria-label={`Search your ${kindNouns[kind]}`}
          className={`${inputClass} pl-8`}
        />
      </div>
      {matches.length ? (
        <ul className="max-h-52 overflow-y-auto rounded-md border border-zinc-800 bg-zinc-950">
          {matches.map((option) => (
            <li key={option.value}>
              <button
                type="button"
                onClick={() => {
                  onPick(option);
                  setQuery("");
                  setIsChanging(false);
                }}
                className={`block min-h-10 w-full truncate px-3 py-2 text-left text-sm transition hover:bg-zinc-800 focus-visible:bg-zinc-800 focus-visible:outline-none ${option.value === value ? "text-emerald-300" : "text-zinc-300"}`}
              >
                {option.label}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-zinc-500" role="status">
          {searching ? "Searching…" : options.length ? "Nothing matches that search." : `You have no ${kindNouns[kind]} yet.`}
        </p>
      )}
    </div>
  );
}

/**
 * Where a button goes, chosen the way a shop owner thinks about it ("this
 * product", "that collection") rather than by typing a URL. What's stored is
 * the destination, and the real path is derived from it at render time.
 */
export function LinkPicker({ link, onChange, required }: { link: HeroLink; onChange: (link: HeroLink) => void; required?: boolean }) {
  const href = hrefForLink(link);
  const problem = link.type === "none" ? (required ? "Choose where this button goes." : null) : link.value || required ? linkProblem(link) : null;
  const [pageChoices, setPageChoices] = useState<Option[]>([]);
  const [articleChoices, setArticleChoices] = useState<Option[]>([]);

  useEffect(() => {
    if (link.type !== "page") return;
    let cancelled = false;
    load("page")
      .then((result) => !cancelled && setPageChoices(result.options))
      .catch(() => undefined);
    load("article")
      .then((result) => !cancelled && setArticleChoices(result.options))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [link.type]);

  const changeType = (type: HeroLinkType) => {
    if (type === link.type) return;
    onChange({ ...emptyLink(), type });
  };

  const allPages = [...builtInPages, ...pageChoices, ...articleChoices];
  const pageValueKnown = allPages.some((page) => page.value === link.value);

  return (
    <div className="space-y-2">
      <SelectInput value={link.type} options={typeOptions} onChange={changeType} />

      {link.type === "page" ? (
        <select
          aria-label="Page"
          value={link.value}
          onChange={(event) => {
            const value = event.target.value;
            const option = allPages.find((page) => page.value === value);
            onChange({ type: "page", value, label: option?.label ?? value });
          }}
          className={inputClass}
        >
          <option value="">Choose a page…</option>
          {link.value && !pageValueKnown ? <option value={link.value}>{link.label || link.value}</option> : null}
          <optgroup label="Built-in pages">
            {builtInPages.map((page) => (
              <option key={page.value} value={page.value}>
                {page.label}
              </option>
            ))}
          </optgroup>
          {pageChoices.length ? (
            <optgroup label="Your pages">
              {pageChoices.map((page) => (
                <option key={page.value} value={page.value}>
                  {page.label}
                </option>
              ))}
            </optgroup>
          ) : null}
          {articleChoices.length ? (
            <optgroup label="Your articles">
              {articleChoices.map((article) => <option key={article.value} value={article.value}>{article.label}</option>)}
            </optgroup>
          ) : null}
        </select>
      ) : null}

      {link.type === "product" || link.type === "collection" || link.type === "category" ? (
        <Chooser kind={link.type} value={link.value} label={link.label} onPick={(option) => onChange({ type: link.type, value: option.value, label: option.label })} />
      ) : null}

      {link.type === "custom" ? (
        <TextInput value={link.value} onChange={(value) => onChange({ ...link, value, label: value })} placeholder="https://example.com/sale" invalid={Boolean(link.value) && !href} />
      ) : null}

      {link.type === "anchor" ? (
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-zinc-500">#</span>
          <TextInput value={link.value.replace(/^#/, "")} onChange={(value) => onChange({ ...link, value, label: `#${value}` })} placeholder="new-arrivals" invalid={Boolean(link.value) && !href} />
        </div>
      ) : null}

      {href ? <p className="truncate text-xs text-zinc-500">Goes to <span className="font-mono text-zinc-400">{href}</span></p> : null}
      {problem ? <Notice tone={required ? "error" : "warn"}>{problem}</Notice> : null}
    </div>
  );
}
