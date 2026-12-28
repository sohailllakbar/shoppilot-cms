import { articleCard, journalDay, t, tn } from "@shoppilot/shared";
import { ArticleCards, SectionHeading } from "@shoppilot/shared/react";
import { Link, useLoaderData } from "react-router-dom";
import { PageBanner } from "../../components/PageBanner";
import { ProductCard } from "../../components/ProductCard";
import { renderRouterLink } from "../../components/renderRouterLink";
import { ShareButton } from "../../components/ShareButton";
import { WidePhoto } from "../../components/StorePhoto";
import { TextContent } from "../../components/TextContent";
import { useStoreCurrency } from "../../lib/storefront";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import type { ArticleLoaderData } from "./loader";

export default function ArticlePage() {
  const { article, more, timeZone } = useLoaderData() as ArticleLoaderData;
  const currency = useStoreCurrency();
  useDocumentMeta({ title: article.metaTitle || article.title, description: article.metaDescription || article.excerpt || t("Read {title}.", { title: article.title }), image: article.ogImage || article.photo });

  const facts = [journalDay(article.publishedAt, timeZone), tn(article.minutes ?? 1, "{n} minute to read", "{n} minutes to read"), article.author ? t("By {name}", { name: article.author }) : ""].filter(Boolean);
  // One or two products in a grid of four would stand lost at the side.
  const productWidth = article.products.length > 2 ? "w-[calc(50%-0.375rem)] md:w-[calc((100%-2.5rem)/3)] xl:w-[calc((100%-3.75rem)/4)]" : "w-[calc(50%-0.375rem)] md:w-72";

  return (
    <article className="bg-page">
      <PageBanner title={article.title} parent={{ label: t("Journal"), to: "/journal" }} description={article.excerpt || undefined}>
        <p className="mt-4 flex flex-wrap items-center justify-center gap-x-2.5 text-[13px] leading-6 text-slate-600">
          {facts.map((fact, index) => <span key={fact}>{index ? <span aria-hidden="true" className="me-2.5">·</span> : null}{fact}</span>)}
        </p>
      </PageBanner>

      {article.photo ? (
        <div className="mx-auto max-w-[1160px] sm:px-6">
          <WidePhoto src={article.photo} sizes="(min-width: 1160px) 1112px, 100vw" alt="" fetchPriority="high" className="aspect-[4/3] w-full bg-photo-ground object-cover sm:aspect-[16/9] sm:rounded-photo" />
        </div>
      ) : null}

      <div className="mx-auto max-w-[70ch] px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-12">
        <TextContent content={article.content} />
        <div className="mt-10 flex flex-wrap items-center justify-between gap-x-6 border-t border-slate-200 pt-3">
          {article.topic ? <Link to={`/journal?topic=${encodeURIComponent(article.topic)}`} className="link-quiet underline">{t("More about {topic}", { topic: t(article.topic) })}</Link> : <Link to="/journal" className="link-quiet underline">{t("All articles")}</Link>}
          <ShareButton name={article.title} />
        </div>
      </div>

      {article.products.length ? (
        <section aria-label={t("In this article")} className="border-t border-slate-200 bg-soft">
          <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
            <SectionHeading title={t("In this article")} />
            <ul className="mt-7 flex flex-wrap justify-center gap-x-3 gap-y-8 md:gap-x-5 md:gap-y-10">
              {article.products.map((product) => <li key={product._id} className={productWidth}><ProductCard product={product} currency={currency} /></li>)}
            </ul>
          </div>
        </section>
      ) : null}

      {more.length ? <div className="border-t border-slate-200"><ArticleCards heading={{ title: t("More to read") }} items={more.map((item) => articleCard(item, timeZone))} allHref="/journal" renderLink={renderRouterLink} /></div> : null}
    </article>
  );
}
