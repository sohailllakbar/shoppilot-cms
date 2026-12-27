import { Link, useLoaderData } from "react-router-dom";
import { PageBanner } from "../../components/PageBanner";
import { safeHtml } from "../../lib/safeHtml";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import type { CmsPage } from "./loader";

const hasHtml = (content: string) => /<\/?[a-z][\s\S]*>/i.test(content);

export default function CmsPageRoute() {
  const { page } = useLoaderData() as { page: CmsPage };
  useDocumentMeta({ title: page.metaTitle || page.title, description: page.metaDescription || page.excerpt || `Read ${page.title}.`, image: page.ogImage || page.featuredImage });

  return (
    <article className="bg-white">
      <PageBanner title={page.title} description={page.excerpt || undefined} image={page.featuredImage || undefined} />
      <div className="mx-auto max-w-[70ch] px-4 pb-14 pt-4 sm:px-6 sm:pb-20 sm:pt-8">
        {page.content?.trim() ? <CmsContent content={page.content} /> : <p className="py-6 text-center text-[15px] text-slate-600">There is nothing here yet. Please come back soon.</p>}
        <Link to="/products" className="link-quiet mt-8 underline">Keep shopping</Link>
      </div>
    </article>
  );
}

function CmsContent({ content }: { content: string }) {
  if (hasHtml(content)) {
    return (
      <div
        className="cms-content overflow-x-auto break-words text-slate-700"
        dangerouslySetInnerHTML={{ __html: safeHtml(content) }}
      />
    );
  }

  const blocks = content
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
  return (
    <div className="space-y-6 break-words text-slate-700">
      {blocks.map((block, index) => (
        <PlainTextBlock key={`${block.slice(0, 24)}-${index}`} block={block} />
      ))}
    </div>
  );
}

function PlainTextBlock({ block }: { block: string }) {
  if (/^#{1,3}\s/.test(block)) {
    const text = block.replace(/^#{1,3}\s/, "");
    return (
      <h2 className="heading pt-2 text-xl text-slate-950 sm:text-2xl">
        {text}
      </h2>
    );
  }

  const lines = block
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.every((line) => /^[-*]\s+/.test(line))) {
    return (
      <ul className="list-disc space-y-2.5 pl-5 text-base leading-8 marker:text-slate-400">
        {lines.map((line) => (
          <li key={line}>{line.replace(/^[-*]\s+/, "")}</li>
        ))}
      </ul>
    );
  }

  if (lines.every((line) => /^\d+\.\s+/.test(line))) {
    return (
      <ol className="list-decimal space-y-2.5 pl-5 text-base leading-8 marker:text-slate-500">
        {lines.map((line) => (
          <li key={line}>{line.replace(/^\d+\.\s+/, "")}</li>
        ))}
      </ol>
    );
  }

  if (block.startsWith(">")) {
    return (
      <blockquote className="border-l-2 border-brand-ink pl-5 text-lg leading-8 text-slate-800">
        {block.replace(/^>\s?/, "")}
      </blockquote>
    );
  }

  return <p className="whitespace-pre-line text-base leading-8 text-slate-600">{block}</p>;
}
