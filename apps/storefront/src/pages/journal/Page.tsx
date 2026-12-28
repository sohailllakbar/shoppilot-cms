import { articleCard, t } from "@shoppilot/shared";
import { ArticleCards } from "@shoppilot/shared/react";
import { Link, useLoaderData } from "react-router-dom";
import { CatalogLinks } from "../../components/catalog/CatalogLinks";
import { EmptyNote } from "../../components/EmptyNote";
import { PageBanner } from "../../components/PageBanner";
import { renderRouterLink } from "../../components/renderRouterLink";
import { StorePhoto } from "../../components/StorePhoto";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import type { JournalLoaderData } from "./loader";

const addressOf = (topic: string, page = 1) => {
  const search = new URLSearchParams({ ...(topic ? { topic } : {}), ...(page > 1 ? { page: String(page) } : {}) }).toString();
  return `/journal${search ? `?${search}` : ""}`;
};

export default function JournalPage() {
  const { articles, topics, pagination, topic, timeZone } = useLoaderData() as JournalLoaderData;
  useDocumentMeta({ title: t("Journal"), noindex: !articles.length });
  const [first, ...others] = articles.map((article) => articleCard(article, timeZone));

  if (!first) {
    return (
      <>
        <PageBanner title={t("Journal")} />
        <EmptyNote icon="chat" title={topic ? t("Nothing about this yet") : t("No articles yet")} text={t("Please come back soon.")}>
          {topic || pagination.page > 1 ? <Link to="/journal" className="btn btn-primary">{t("All articles")}</Link> : <Link to="/products" className="btn btn-primary">{t("See all products")}</Link>}
        </EmptyNote>
      </>
    );
  }

  const small = [first.topic, first.day].filter(Boolean).join(" • ");

  return (
    <div className="bg-page pb-14 sm:pb-20">
      <PageBanner title={t("Journal")} />

      <div className="pb-6 sm:pb-10"><CatalogLinks label={t("Topics")} current={addressOf(topic)} links={["", ...topics].map((each) => ({ label: each ? t(each) : t("All"), to: addressOf(each) }))} /></div>

      {/* The newest one, large. On a wide screen its words stand beside the photo. */}
      <section aria-label={first.title} className="mx-auto max-w-[1400px] sm:px-6 lg:px-8">
        <Link to={first.href} className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-4 lg:grid lg:grid-cols-12 lg:items-center lg:gap-12">
          {first.photo ? (
            <div className="overflow-hidden bg-photo-ground sm:rounded-photo lg:col-span-7">
              <StorePhoto src={first.photo} alt="" widths={[480, 768, 1080, 1440, 1920]} defaultWidth={1080} sizes="(min-width: 1400px) 780px, (min-width: 1024px) 58vw, 100vw" fetchPriority="high" className="aspect-[4/3] w-full object-cover transition-transform duration-1000 group-hover:scale-[1.02] motion-reduce:transform-none motion-reduce:transition-none sm:aspect-[16/9] lg:aspect-[4/3]" />
            </div>
          ) : null}
          <div className={`px-4 pt-5 sm:px-0 sm:pt-6 lg:pt-0 ${first.photo ? "lg:col-span-5" : "bg-soft py-10 text-center sm:px-10 sm:py-16 lg:col-span-12 lg:py-20"}`}>
            {small ? <p className="text-[13px] leading-6 text-slate-600">{small}</p> : null}
            <h2 className="heading mt-1.5 text-[1.625rem] leading-tight text-slate-950 underline-offset-4 group-hover:underline group-hover:decoration-1 sm:text-[2rem] lg:text-[2.5rem]">{first.title}</h2>
            {first.text ? <p className="mt-3 text-pretty text-[15px] leading-7 text-slate-600 sm:text-base">{first.text}</p> : null}
            <span className="mt-4 inline-block text-sm font-medium text-slate-950 underline underline-offset-4">{t("Read more")}</span>
          </div>
        </Link>
      </section>

      {others.length ? <div className="pt-12 sm:pt-16 lg:pt-20"><ArticleCards items={others} look="grid" renderLink={renderRouterLink} /></div> : null}

      {pagination.totalPages > 1 ? (
        <nav aria-label={t("More articles")} className="mx-auto mt-12 flex max-w-[1400px] justify-center gap-3 px-4 sm:mt-16">
          {pagination.page > 1 ? <Link to={addressOf(topic, pagination.page - 1)} className="btn btn-outline">{t("Newer articles")}</Link> : null}
          {pagination.page < pagination.totalPages ? <Link to={addressOf(topic, pagination.page + 1)} className="btn btn-outline">{t("Older articles")}</Link> : null}
        </nav>
      ) : null}
    </div>
  );
}
