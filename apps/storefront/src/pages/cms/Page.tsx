import { Link, useLoaderData } from "react-router-dom";
import { PageBanner } from "../../components/PageBanner";
import { useDocumentMeta } from "../../lib/useDocumentMeta";
import type { CmsPage } from "./loader";

export { cmsPageLoader } from "./loader";

const sanitizeCmsHtml = (html: string) =>
  html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, "")
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, "")
    .replace(/\son\w+="[^"]*"/gi, "")
    .replace(/\son\w+='[^']*'/gi, "")
    .replace(/href=(["'])javascript:[\s\S]*?\1/gi, 'href="#"');

const hasHtml = (content: string) => /<\/?[a-z][\s\S]*>/i.test(content);

export default function CmsPageRoute() {
  const { page } = useLoaderData() as { page: CmsPage };
  useDocumentMeta({ title: page.metaTitle || page.title, description: page.metaDescription || page.excerpt || `Read ${page.title}.`, image: page.ogImage || page.featuredImage });

  return (
    <article className="bg-white">
      <PageBanner title={page.title} description={page.excerpt || undefined} image={page.featuredImage || undefined} />
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        {page.content?.trim() ? <CmsContent content={page.content} /> : <p className="py-6 text-center text-sm text-slate-500">This page has no content yet. Please check back soon.</p>}
        <Link to="/products" className="mt-8 inline-flex min-h-11 items-center text-sm font-semibold text-slate-600 underline underline-offset-4 hover:text-slate-950">Continue shopping</Link>
      </div>
    </article>
  );
}

function CmsContent({ content }: { content: string }) {
  if (hasHtml(content)) {
    return (
      <div
        className="cms-content overflow-x-auto break-words text-slate-700"
        dangerouslySetInnerHTML={{ __html: sanitizeCmsHtml(content) }}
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
      <h2 className="text-xl font-semibold text-slate-950 sm:text-2xl">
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
      <ol className="list-decimal space-y-2.5 pl-5 text-base leading-8 marker:font-semibold marker:text-slate-500">
        {lines.map((line) => (
          <li key={line}>{line.replace(/^\d+\.\s+/, "")}</li>
        ))}
      </ol>
    );
  }

  if (block.startsWith(">")) {
    return (
      <blockquote className="border-l-4 border-slate-950 bg-slate-50 px-5 py-4 text-base font-medium leading-8 text-slate-700">
        {block.replace(/^>\s?/, "")}
      </blockquote>
    );
  }

  return <p className="whitespace-pre-line text-base leading-8 text-slate-600">{block}</p>;
}
