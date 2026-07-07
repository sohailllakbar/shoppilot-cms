import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StorefrontShell } from "../../components/StorefrontHeader";
import { fetchStorefrontApi, fallbackImage } from "../../lib/storefront";

type RouteParams = {
  slug: string;
};

type CmsPage = {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featuredImage: string;
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string[];
  status: "draft" | "published" | "archived";
  isFeatured: boolean;
  publishedAt?: string | null;
  updatedAt?: string;
};

const loadCmsPage = async (slug: string) => {
  const data = await fetchStorefrontApi<{ page: CmsPage | null }>(`/api/pages/slug/${slug}`, { page: null });
  const page = data.page;
  return page && page.status === "published" ? page : null;
};

const formatDate = (value?: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat("en-PK", { dateStyle: "medium" }).format(date);
};

const sanitizeCmsHtml = (html: string) =>
  html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, "")
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, "")
    .replace(/\son\w+="[^"]*"/gi, "")
    .replace(/\son\w+='[^']*'/gi, "")
    .replace(/href=(["'])javascript:[\s\S]*?\1/gi, "href=\"#\"");

const hasHtml = (content: string) => /<\/?[a-z][\s\S]*>/i.test(content);

export async function generateMetadata({ params }: { params: Promise<RouteParams> }): Promise<Metadata> {
  const { slug } = await params;
  const page = await loadCmsPage(slug);
  if (!page) {
    return {
      title: "Page not found",
      description: "This storefront page is not available."
    };
  }

  return {
    title: page.metaTitle || page.title,
    description: page.metaDescription || page.excerpt || `Read ${page.title}.`,
    keywords: page.metaKeywords?.length ? page.metaKeywords : undefined
  };
}

export default async function CmsPageRoute({ params }: { params: Promise<RouteParams> }) {
  const { slug } = await params;
  const page = await loadCmsPage(slug);
  if (!page) notFound();

  const updatedDate = formatDate(page.updatedAt || page.publishedAt);

  return (
    <StorefrontShell label={page.title}>
      <article className="bg-[#f7f7f5]">
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-[1120px] px-4 py-10 sm:px-6 sm:py-14 lg:px-10">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Store information</p>
            <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_220px] lg:items-end">
              <div>
                <h1 className="max-w-4xl text-4xl font-semibold leading-tight tracking-tight text-slate-950 sm:text-5xl">{page.title}</h1>
                {page.excerpt ? <p className="mt-5 max-w-3xl text-base leading-7 text-slate-500">{page.excerpt}</p> : null}
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-500">
                {updatedDate ? <span>Updated {updatedDate}</span> : <span>Published page</span>}
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1120px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10">
          {page.featuredImage ? (
            <div className="mb-8 overflow-hidden rounded-[1.5rem] border border-slate-200 bg-slate-100 shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={page.featuredImage || fallbackImage} alt={page.title} className="aspect-[16/8] w-full object-cover" />
            </div>
          ) : null}

          {page.content?.trim() ? <CmsContent content={page.content} /> : <EmptyContent />}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/" className="rounded-full bg-slate-950 px-5 py-3 text-center text-sm font-bold text-white transition hover:bg-slate-800">Back to home</Link>
            <Link href="/products" className="rounded-full border border-slate-300 px-5 py-3 text-center text-sm font-bold text-slate-700 transition hover:bg-white">Browse products</Link>
          </div>
        </section>
      </article>
    </StorefrontShell>
  );
}

function CmsContent({ content }: { content: string }) {
  if (hasHtml(content)) {
    return (
      <div
        className="cms-content overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white px-5 py-6 text-slate-700 shadow-sm sm:px-8 sm:py-9"
        dangerouslySetInnerHTML={{ __html: sanitizeCmsHtml(content) }}
      />
    );
  }

  const blocks = content.split(/\n{2,}/).map((block) => block.trim()).filter(Boolean);
  return (
    <div className="rounded-[1.5rem] border border-slate-200 bg-white px-5 py-6 shadow-sm sm:px-8 sm:py-9">
      <div className="space-y-6 text-slate-700">
        {blocks.map((block, index) => <PlainTextBlock key={`${block.slice(0, 24)}-${index}`} block={block} />)}
      </div>
    </div>
  );
}

function PlainTextBlock({ block }: { block: string }) {
  if (/^#{1,3}\s/.test(block)) {
    const text = block.replace(/^#{1,3}\s/, "");
    return <h2 className="text-2xl font-semibold tracking-tight text-slate-950">{text}</h2>;
  }

  const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
  if (lines.every((line) => /^[-*]\s+/.test(line))) {
    return (
      <ul className="list-disc space-y-2 pl-5 text-base leading-8">
        {lines.map((line) => <li key={line}>{line.replace(/^[-*]\s+/, "")}</li>)}
      </ul>
    );
  }

  if (lines.every((line) => /^\d+\.\s+/.test(line))) {
    return (
      <ol className="list-decimal space-y-2 pl-5 text-base leading-8">
        {lines.map((line) => <li key={line}>{line.replace(/^\d+\.\s+/, "")}</li>)}
      </ol>
    );
  }

  if (block.startsWith(">")) {
    return <blockquote className="border-l-4 border-slate-950 bg-slate-50 px-5 py-4 text-base font-medium leading-8 text-slate-700">{block.replace(/^>\s?/, "")}</blockquote>;
  }

  return <p className="whitespace-pre-line text-base leading-8 text-slate-700">{block}</p>;
}

function EmptyContent() {
  return (
    <div className="rounded-[1.5rem] border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-sm">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Content coming soon</p>
      <h2 className="mt-2 text-2xl font-semibold text-slate-950">This page is being prepared</h2>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-500">The store team can add content for this page from the CMS.</p>
    </div>
  );
}
