import { isHtml, t, type TextBlock, textBlocks } from "@shoppilot/shared";
import { Link, useLoaderData } from "react-router-dom";
import { PageBanner } from "../../components/PageBanner";
import { safeHtml } from "../../lib/safeHtml";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import type { CmsPage } from "./loader";

export default function CmsPageRoute() {
  const { page } = useLoaderData() as { page: CmsPage };
  useDocumentMeta({ title: page.metaTitle || page.title, description: page.metaDescription || page.excerpt || t("Read {title}.", { title: page.title }), image: page.ogImage || page.featuredImage });

  return (
    <article className="bg-page">
      <PageBanner title={page.title} description={page.excerpt || undefined} image={page.featuredImage || undefined} />
      <div className="mx-auto max-w-[70ch] px-4 pb-14 pt-4 sm:px-6 sm:pb-20 sm:pt-8">
        {page.content?.trim() ? <CmsContent content={page.content} /> : <p className="py-6 text-center text-[15px] text-slate-600">{t("There is nothing here yet. Please come back soon.")}</p>}
        <Link to="/products" className="link-quiet mt-8 underline">{t("Keep shopping")}</Link>
      </div>
    </article>
  );
}

function CmsContent({ content }: { content: string }) {
  if (isHtml(content)) {
    return (
      <div
        className="cms-content overflow-x-auto break-words text-slate-700"
        dangerouslySetInnerHTML={{ __html: safeHtml(content) }}
      />
    );
  }

  return (
    <div className="space-y-6 break-words text-slate-700">
      {textBlocks(content).map((block, index) => <Block key={index} block={block} />)}
    </div>
  );
}

function Block({ block }: { block: TextBlock }) {
  if (block.kind === "heading") return <h2 className="heading pt-2 text-xl text-slate-950 sm:text-2xl">{block.text}</h2>;
  if (block.kind === "list") return <ul className="list-disc space-y-2.5 ps-5 text-base leading-8 marker:text-slate-400">{block.lines.map((line, index) => <li key={index}>{line}</li>)}</ul>;
  if (block.kind === "numbers") return <ol className="list-decimal space-y-2.5 ps-5 text-base leading-8 marker:text-slate-500">{block.lines.map((line, index) => <li key={index}>{line}</li>)}</ol>;
  if (block.kind === "quote") return <blockquote className="whitespace-pre-line border-s-2 border-brand-ink ps-5 text-lg leading-8 text-slate-800">{block.text}</blockquote>;
  return <p className="whitespace-pre-line text-base leading-8 text-slate-600">{block.text}</p>;
}
