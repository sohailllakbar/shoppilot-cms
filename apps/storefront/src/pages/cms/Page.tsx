import { t } from "@shoppilot/shared";
import { Link, useLoaderData } from "react-router-dom";
import { PageBanner } from "../../components/PageBanner";
import { TextContent } from "../../components/TextContent";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import type { CmsPage } from "./loader";

export default function CmsPageRoute() {
  const { page } = useLoaderData() as { page: CmsPage };
  useDocumentMeta({ title: page.metaTitle || page.title, description: page.metaDescription || page.excerpt || t("Read {title}.", { title: page.title }), image: page.ogImage || page.featuredImage });

  return (
    <article className="bg-page">
      <PageBanner title={page.title} description={page.excerpt || undefined} image={page.featuredImage || undefined} />
      <div className="mx-auto max-w-[70ch] px-4 pb-14 pt-4 sm:px-6 sm:pb-20 sm:pt-8">
        {page.content?.trim() ? <TextContent content={page.content} /> : <p className="py-6 text-center text-[15px] text-slate-600">{t("There is nothing here yet. Please come back soon.")}</p>}
        <Link to="/products" className="link-quiet mt-8 underline">{t("Keep shopping")}</Link>
      </div>
    </article>
  );
}
