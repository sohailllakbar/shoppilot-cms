import Link from "next/link";
import type { Metadata } from "next";
import { StorefrontShell } from "../components/StorefrontHeader";
import { fetchStorefrontApi } from "../lib/storefront";

type SearchParams = {
  category?: string;
  featured?: string;
  q?: string;
};

type FAQ = {
  _id: string;
  question: string;
  answer: string;
  slug: string;
  category: string;
  tags: string[];
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
};

const categories = ["general", "orders", "shipping", "returns", "payments", "products", "account", "technical", "other"];

export const metadata: Metadata = {
  title: "FAQs",
  description: "Find answers about orders, shipping, payments, returns, products, and customer support."
};

export default async function FAQsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const query = new URLSearchParams({ limit: "100" });
  if (params.category) query.set("category", params.category);
  if (params.featured === "true") query.set("isFeatured", "true");
  const data = await fetchStorefrontApi<{ faqs?: FAQ[]; items?: FAQ[] }>(`/api/faqs/active?${query.toString()}`, {});
  const allFaqs = data.faqs ?? data.items ?? [];
  const search = (params.q || "").trim().toLowerCase();
  const faqs = search ? allFaqs.filter((faq) => [faq.question, faq.answer, faq.category, ...faq.tags].some((value) => value.toLowerCase().includes(search))) : allFaqs;
  const categoryHref = (category?: string) => {
    const next = new URLSearchParams();
    if (category) next.set("category", category);
    if (params.q) next.set("q", params.q);
    return `/faqs${next.toString() ? `?${next.toString()}` : ""}`;
  };

  return (
    <StorefrontShell label="FAQs">
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 sm:py-14 lg:px-10">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Help center</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">Frequently asked questions</h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-500">Find answers about orders, shipping, payments, returns, and product support. Use search or filter by topic to move faster.</p>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1200px] gap-6 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[280px_minmax(0,1fr)] lg:px-10">
        <aside className="space-y-4 lg:sticky lg:top-20 lg:h-fit">
          <form className="rounded-[1.35rem] border border-slate-200 bg-white p-4 shadow-sm">
            <input type="hidden" name="category" value={params.category || ""} />
            <label className="sr-only" htmlFor="faq-search">Search FAQs</label>
            <input id="faq-search" name="q" defaultValue={params.q || ""} placeholder="Search FAQs" className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none transition focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10" />
            <button className="mt-3 h-11 w-full rounded-full bg-slate-950 text-sm font-bold text-white transition hover:bg-slate-800">Search</button>
          </form>
          <div className="rounded-[1.35rem] border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Categories</p>
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1 lg:block lg:space-y-1 lg:overflow-visible lg:pb-0">
              <FilterLink href={categoryHref()} active={!params.category}>All FAQs</FilterLink>
              {categories.map((category) => <FilterLink key={category} href={categoryHref(category)} active={params.category === category}>{category}</FilterLink>)}
            </div>
          </div>
        </aside>

        <div className="min-w-0 space-y-3">
          <div className="rounded-[1.35rem] border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-500 shadow-sm">
            {faqs.length} {faqs.length === 1 ? "answer" : "answers"}{params.category ? ` in ${params.category}` : ""}{params.q ? ` for "${params.q}"` : ""}
          </div>
          {faqs.length ? faqs.map((faq) => (
            <details key={faq._id} className="group rounded-[1.35rem] border border-slate-200 bg-white p-4 shadow-sm open:border-slate-300 sm:p-5">
              <summary className="cursor-pointer list-none text-base font-semibold text-slate-950 focus:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10">
                <span className="flex items-start justify-between gap-4">
                  <span className="leading-7">{faq.question}</span>
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500 transition group-open:rotate-45">+</span>
                </span>
              </summary>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">{faq.answer}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold uppercase text-slate-600">{faq.category}</span>
                {faq.isFeatured ? <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">Featured</span> : null}
                {faq.tags.map((tag) => <span key={tag} className="rounded-full bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-500">{tag}</span>)}
              </div>
            </details>
          )) : (
            <div className="rounded-[1.5rem] border border-dashed border-slate-300 bg-white p-8 text-center shadow-sm sm:p-12">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">No answers found</p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-950">No FAQs match this view</h2>
              <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-500">Try another keyword, choose a different category, or contact support for help.</p>
              <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                <Link href="/faqs" className="rounded-full border border-slate-300 px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50">Clear filters</Link>
                <Link href="/contact" className="rounded-full bg-slate-950 px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-800">Contact support</Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </StorefrontShell>
  );
}

function FilterLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return <Link href={href} className={`block shrink-0 rounded-full px-3 py-2 text-sm font-semibold capitalize transition lg:rounded-lg ${active ? "bg-slate-950 text-white" : "text-slate-600 hover:bg-slate-100"}`}>{children}</Link>;
}
