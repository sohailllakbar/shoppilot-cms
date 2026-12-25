import { useDocumentMeta } from "../../lib/useDocumentMeta";
import { Form, Link, useLoaderData } from "react-router-dom";
import type { ReactNode } from "react";
import { PageBanner } from "../../components/PageBanner";
import type { FaqsLoaderData } from "./loader";

export { faqsLoader } from "./loader";

const categories = ["general", "orders", "shipping", "returns", "payments", "products", "account", "technical", "other"];

export default function FAQsPage() {
  useDocumentMeta({ title: "FAQs" });
  const { params, faqs } = useLoaderData() as FaqsLoaderData;

  const categoryHref = (category?: string) => {
    const next = new URLSearchParams();
    if (category) next.set("category", category);
    if (params.q) next.set("q", params.q);
    return `/faqs${next.toString() ? `?${next.toString()}` : ""}`;
  };

  return (
    <>
      <PageBanner title="Frequently asked questions" current="FAQs" />

      <section className="mx-auto grid max-w-[1500px] grid-cols-1 gap-7 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10 lg:px-10">
        <aside className="min-w-0 space-y-4 lg:sticky lg:top-24 lg:h-fit">
          <Form className="flex gap-2">
            <input type="hidden" name="category" value={params.category || ""} />
            <label className="sr-only" htmlFor="faq-search">Search FAQs</label>
            <input id="faq-search" name="q" defaultValue={params.q || ""} placeholder="Search FAQs" className="min-h-11 min-w-0 flex-1 rounded-full border border-slate-300 bg-white px-4 text-sm outline-none placeholder:text-slate-400 focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10" />
            <button className="min-h-11 rounded-full bg-brand px-4 text-sm font-bold text-on-brand transition hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/20">Search</button>
          </Form>
          <nav aria-label="FAQ topics" className="no-scrollbar flex gap-2 overflow-x-auto lg:block lg:space-y-1 lg:overflow-visible">
            <FilterLink href={categoryHref()} active={!params.category}>All FAQs</FilterLink>
            {categories.map((category) => <FilterLink key={category} href={categoryHref(category)} active={params.category === category}>{category}</FilterLink>)}
          </nav>
        </aside>

        <div className="min-w-0">
          <p className="mb-2 text-sm text-slate-500">
            {faqs.length} {faqs.length === 1 ? "answer" : "answers"}{params.category ? ` in ${params.category}` : ""}{params.q ? ` for "${params.q}"` : ""}
          </p>
          {faqs.length ? faqs.map((faq) => (
            <details key={faq._id} className="group border-b border-slate-200">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-base font-semibold text-slate-950 focus:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10">
                <span className="leading-7">{faq.question}</span>
                <span aria-hidden="true" className="shrink-0 text-2xl font-light text-slate-400 transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="whitespace-pre-wrap pb-5 text-sm leading-7 text-slate-600">{faq.answer}</p>
            </details>
          )) : (
            <div className="py-12 text-center">
              <h2 className="text-xl font-semibold text-slate-950">No answers found</h2>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">Try another word or topic, or ask us directly.</p>
              <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link to="/contact" className="inline-flex min-h-12 items-center justify-center rounded-full bg-brand px-8 text-sm font-bold uppercase tracking-[0.08em] text-on-brand hover:bg-brand-hover">Contact us</Link>
                <Link to="/faqs" className="inline-flex min-h-11 items-center text-sm font-semibold text-slate-600 underline underline-offset-4 hover:text-slate-950">Clear filters</Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

function FilterLink({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return <Link to={href} className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-4 py-2 text-sm font-semibold capitalize transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10 lg:flex lg:w-full lg:rounded-md ${active ? "bg-brand text-on-brand" : "text-slate-600 hover:bg-slate-100"}`}>{children}</Link>;
}
