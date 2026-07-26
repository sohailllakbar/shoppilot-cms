import Link from "next/link";
import type { Metadata } from "next";
import { StorefrontShell } from "../components/StorefrontHeader";
import { fetchStorefrontApi } from "../lib/server-fetch";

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
      <section className="border-b border-[#e8dfd2] bg-[radial-gradient(circle_at_top_right,_rgba(244,238,228,0.82),_transparent_34%),white]">
        <div className="mx-auto max-w-[1500px] px-4 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Help center</p>
          <h1 className="mt-3 max-w-4xl text-4xl font-semibold tracking-[-0.04em] text-slate-950 sm:text-5xl lg:text-6xl">Frequently asked questions</h1>
          <p className="mt-5 max-w-3xl text-sm leading-7 text-slate-600 sm:text-base">Find answers about orders, shipping, payments, returns, and product support. Use search or filter by topic to move faster.</p>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1500px] gap-7 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-8 lg:px-10 lg:py-14">
        <aside className="space-y-4 lg:sticky lg:top-24 lg:h-fit">
          <form className="rounded-3xl border border-[#e8dfd2] bg-white p-5 shadow-[0_18px_48px_-42px_rgba(15,23,42,0.42)]">
            <input type="hidden" name="category" value={params.category || ""} />
            <label className="sr-only" htmlFor="faq-search">Search FAQs</label>
            <input id="faq-search" name="q" defaultValue={params.q || ""} placeholder="Search FAQs" className="min-h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10" />
            <button className="mt-3 min-h-12 w-full rounded-2xl bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-slate-950/15 transition hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/20">Search</button>
          </form>
          <div className="rounded-3xl border border-[#e8dfd2] bg-white p-5 shadow-[0_18px_48px_-42px_rgba(15,23,42,0.42)]">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Categories</p>
            <div className="mt-4 flex gap-2 overflow-x-auto pb-1 lg:block lg:space-y-1.5 lg:overflow-visible lg:pb-0">
              <FilterLink href={categoryHref()} active={!params.category}>All FAQs</FilterLink>
              {categories.map((category) => <FilterLink key={category} href={categoryHref(category)} active={params.category === category}>{category}</FilterLink>)}
            </div>
          </div>
        </aside>

        <div className="min-w-0 space-y-4">
          <div className="rounded-2xl border border-[#e8dfd2] bg-[#fbfaf8] px-5 py-4 text-sm font-semibold text-slate-600 shadow-[0_14px_36px_-32px_rgba(15,23,42,0.35)]">
            {faqs.length} {faqs.length === 1 ? "answer" : "answers"}{params.category ? ` in ${params.category}` : ""}{params.q ? ` for "${params.q}"` : ""}
          </div>
          {faqs.length ? faqs.map((faq) => (
            <details key={faq._id} className="group rounded-3xl border border-[#e8dfd2] bg-white p-5 shadow-[0_18px_48px_-42px_rgba(15,23,42,0.42)] transition open:border-[#d8cdbf] open:shadow-[0_24px_54px_-40px_rgba(15,23,42,0.45)] sm:p-6">
              <summary className="cursor-pointer list-none rounded-xl text-base font-semibold text-slate-950 focus:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10">
                <span className="flex items-start justify-between gap-4">
                  <span className="leading-7">{faq.question}</span>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-slate-200 bg-[#fbfaf8] text-lg text-slate-500 transition group-open:rotate-45 group-open:border-slate-300 group-open:bg-white">+</span>
                </span>
              </summary>
              <p className="mt-5 whitespace-pre-wrap border-t border-[#eee7dc] pt-5 text-sm leading-7 text-slate-600">{faq.answer}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-bold uppercase text-slate-600">{faq.category}</span>
                {faq.isFeatured ? <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">Featured</span> : null}
                {faq.tags.map((tag) => <span key={tag} className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-500">{tag}</span>)}
              </div>
            </details>
          )) : (
            <div className="rounded-3xl border border-dashed border-[#d8cdbf] bg-[#fbfaf8] px-5 py-12 text-center shadow-[0_18px_48px_-44px_rgba(15,23,42,0.35)] sm:px-8 sm:py-16">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">No answers found</p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">No FAQs match this view</h2>
              <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-slate-600">Try another keyword, choose a different category, or contact support for help.</p>
              <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                <Link href="/faqs" className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10">Clear filters</Link>
                <Link href="/contact" className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-slate-950 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-slate-950/15 transition hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/20">Contact support</Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </StorefrontShell>
  );
}

function FilterLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return <Link href={href} className={`inline-flex min-h-11 shrink-0 items-center rounded-2xl px-3.5 py-2 text-sm font-semibold capitalize transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10 lg:flex lg:w-full lg:rounded-xl ${active ? "bg-slate-950 text-white" : "text-slate-600 hover:bg-slate-100"}`}>{children}</Link>;
}
