import { t, tn } from "@shoppilot/shared";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import { Form, Link, useLoaderData } from "react-router-dom";
import type { ReactNode } from "react";
import { EmptyNote } from "../../components/EmptyNote";
import { LineIcon } from "../../components/LineIcon";
import { PageBanner } from "../../components/PageBanner";
import type { FaqsLoaderData } from "./loader";

const topics: Record<string, string> = { general: "General", orders: "Orders", shipping: "Delivery", returns: "Returns", payments: "Payment", products: "Products", account: "Your account", technical: "The website", other: "Other" };

export default function FAQsPage() {
  useDocumentMeta({ title: t("FAQs") });
  const { params, faqs } = useLoaderData() as FaqsLoaderData;

  const topicHref = (category?: string) => {
    const next = new URLSearchParams();
    if (category) next.set("category", category);
    if (params.q) next.set("q", params.q);
    return `/faqs${next.toString() ? `?${next.toString()}` : ""}`;
  };

  return (
    <>
      <PageBanner title={t("How can we help?")} current={t("Questions and answers")} />

      <section className="mx-auto max-w-3xl px-4 pb-16 pt-2 sm:px-6 sm:pb-24">
        <Form role="search" className="relative">
          <input type="hidden" name="category" value={params.category || ""} />
          <label className="sr-only" htmlFor="faq-search">{t("Search the answers")}</label>
          <input id="faq-search" name="q" type="search" defaultValue={params.q || ""} placeholder={t("Type a word, such as returns")} className="h-14 w-full rounded-control border border-slate-300 bg-white ps-4 pe-14 text-base text-slate-950 outline-none transition-colors placeholder:text-slate-500 hover:border-slate-500 focus:border-slate-950 focus:ring-1 focus:ring-slate-950" />
          <button aria-label={t("Search")} className="absolute inset-y-0 end-0 grid w-14 place-items-center text-slate-700 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-950"><LineIcon name="search" /></button>
        </Form>
        <nav aria-label={t("Topics")} className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0">
          <Topic href={topicHref()} active={!params.category}>{t("All")}</Topic>
          {Object.entries(topics).map(([topic, name]) => <Topic key={topic} href={topicHref(topic)} active={params.category === topic}>{t(name)}</Topic>)}
        </nav>

        {params.q ? <p role="status" className="mt-6 text-sm text-slate-600">{tn(faqs.length, "{n} answer for “{term}”", "{n} answers for “{term}”", { term: params.q })}</p> : null}
        {faqs.length ? (
          <div className="mt-6 border-t border-slate-200">
            {faqs.map((faq) => (
              <details key={faq._id} className="group border-b border-slate-200">
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-4 text-base text-slate-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 sm:text-[17px]">
                  <span className="leading-6">{faq.question}</span>
                  <LineIcon name="plus" className="h-5 w-5 shrink-0 text-slate-600 transition-transform duration-200 group-open:rotate-45" />
                </summary>
                <p className="max-w-[65ch] whitespace-pre-wrap pb-6 text-[15px] leading-7 text-slate-600">{faq.answer}</p>
              </details>
            ))}
          </div>
        ) : (
          <EmptyNote icon="help" title={t("No answer found")} text={t("Try another word or topic, or ask us yourself.")}>
            <Link to="/contact" className="btn btn-primary">{t("Ask us")}</Link>
            <Link to="/faqs" className="link-quiet underline">{t("Show all answers")}</Link>
          </EmptyNote>
        )}
        {faqs.length ? <p className="mt-10 text-center text-[15px] text-slate-600">{t("Not here? We are happy to help.")} <Link to="/contact" className="text-slate-950 underline underline-offset-4">{t("Ask us")}</Link></p> : null}
      </section>
    </>
  );
}

function Topic({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return <Link to={href} aria-current={active ? "true" : undefined} className={`inline-flex min-h-11 shrink-0 items-center rounded-control border px-4 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 ${active ? "border-brand-ink bg-brand text-on-brand" : "border-slate-300 text-slate-700 hover:border-slate-950"}`}>{children}</Link>;
}
