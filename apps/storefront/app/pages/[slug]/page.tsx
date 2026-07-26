import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StorefrontShell } from "../../components/StorefrontHeader";
import { fallbackImage } from "../../lib/storefront";
import { fetchStorefrontApi } from "../../lib/server-fetch";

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
  const data = await fetchStorefrontApi<{ page: CmsPage | null }>(`/api/pages/slug/${slug}`, {
    page: null,
  });
  const page = data.page;
  return page && page.status === "published" ? page : null;
};

const formatDate = (value?: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : new Intl.DateTimeFormat("en-PK", { dateStyle: "medium" }).format(date);
};

const sanitizeCmsHtml = (html: string) =>
  html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, "")
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, "")
    .replace(/\son\w+="[^"]*"/gi, "")
    .replace(/\son\w+='[^']*'/gi, "")
    .replace(/href=(["'])javascript:[\s\S]*?\1/gi, 'href="#"');

const hasHtml = (content: string) => /<\/?[a-z][\s\S]*>/i.test(content);

export async function generateMetadata({
  params,
}: {
  params: Promise<RouteParams>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = await loadCmsPage(slug);
  if (!page) {
    return {
      title: "Page not found",
      description: "This storefront page is not available.",
    };
  }

  return {
    title: page.metaTitle || page.title,
    description: page.metaDescription || page.excerpt || `Read ${page.title}.`,
    keywords: page.metaKeywords?.length ? page.metaKeywords : undefined,
  };
}

export default async function CmsPageRoute({ params }: { params: Promise<RouteParams> }) {
  const { slug } = await params;
  const page = await loadCmsPage(slug);
  if (!page) notFound();

  const updatedDate = formatDate(page.updatedAt || page.publishedAt);

  return (
    <StorefrontShell label={page.title}>
      <article className="bg-[#fbfaf8]">
        <section className="border-b border-[#e8dfd2] bg-[radial-gradient(circle_at_top_right,_rgba(244,238,228,0.82),_transparent_34%),white]">
          <div className="mx-auto max-w-[1500px] px-4 py-12 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">
              Store information
            </p>
            <div className="mt-5 grid gap-7 lg:grid-cols-[minmax(0,1fr)_240px] lg:items-end lg:gap-10">
              <div>
                <h1 className="max-w-5xl text-4xl font-semibold leading-[1.08] tracking-[-0.04em] text-slate-950 sm:text-5xl lg:text-6xl">
                  {page.title}
                </h1>
                {page.excerpt ? (
                  <p className="mt-5 max-w-3xl text-sm leading-7 text-slate-600 sm:text-base">
                    {page.excerpt}
                  </p>
                ) : null}
              </div>
              <div className="rounded-2xl border border-[#ddd3c5] bg-white/80 px-4 py-3.5 text-sm font-semibold text-slate-600 shadow-sm">
                {updatedDate ? <span>Updated {updatedDate}</span> : <span>Published page</span>}
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 sm:py-12 lg:px-10 lg:py-14">
          {page.featuredImage ? (
            <div className="mb-8 overflow-hidden rounded-3xl border border-[#e8dfd2] bg-[#f3f0eb] shadow-[0_24px_60px_-44px_rgba(15,23,42,0.45)] sm:mb-10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={page.featuredImage || fallbackImage}
                alt={page.title}
                className="aspect-[16/9] w-full object-cover sm:aspect-[16/7]"
              />
            </div>
          ) : null}

          {page.content?.trim() ? <CmsContent content={page.content} /> : <EmptyContent />}

          <div className="mx-auto mt-10 flex max-w-4xl flex-col gap-3 sm:flex-row">
            <Link
              href="/"
              className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-slate-950 px-6 py-3 text-center text-sm font-bold text-white shadow-lg shadow-slate-950/15 transition hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/20"
            >
              Back to home
            </Link>
            <Link
              href="/products"
              className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-slate-300 bg-white px-6 py-3 text-center text-sm font-bold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10"
            >
              Browse products
            </Link>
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
        className="cms-content mx-auto max-w-4xl overflow-x-auto rounded-3xl border border-[#e8dfd2] bg-white px-5 py-7 text-slate-700 shadow-[0_24px_60px_-44px_rgba(15,23,42,0.42)] sm:px-8 sm:py-10 lg:px-10"
        dangerouslySetInnerHTML={{ __html: sanitizeCmsHtml(content) }}
      />
    );
  }

  const blocks = content
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
  return (
    <div className="mx-auto max-w-4xl rounded-3xl border border-[#e8dfd2] bg-white px-5 py-7 shadow-[0_24px_60px_-44px_rgba(15,23,42,0.42)] sm:px-8 sm:py-10 lg:px-10">
      <div className="space-y-8 text-slate-700">
        {blocks.map((block, index) => (
          <PlainTextBlock key={`${block.slice(0, 24)}-${index}`} block={block} />
        ))}
      </div>
    </div>
  );
}

function PlainTextBlock({ block }: { block: string }) {
  if (/^#{1,3}\s/.test(block)) {
    const text = block.replace(/^#{1,3}\s/, "");
    return (
      <h2 className="text-2xl font-semibold tracking-[-0.025em] text-slate-950 sm:text-3xl">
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
      <blockquote className="rounded-r-2xl border-l-4 border-slate-950 bg-[#fbfaf8] px-5 py-5 text-base font-medium leading-8 text-slate-700">
        {block.replace(/^>\s?/, "")}
      </blockquote>
    );
  }

  return <p className="whitespace-pre-line text-base leading-8 text-slate-600">{block}</p>;
}

function EmptyContent() {
  return (
    <div className="mx-auto max-w-4xl overflow-hidden rounded-[2rem] border border-[#e7ded2] bg-white text-center shadow-[0_24px_70px_-48px_rgba(15,23,42,0.45)]">
      <div className="bg-gradient-to-br from-[#fbfaf8] via-white to-[#f2e8dc] px-6 py-12 sm:px-10 sm:py-16">
        <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-3xl bg-[#17120f] text-sm font-black text-white shadow-xl shadow-[#17120f]/15">
          SP
        </span>
        <p className="mt-6 text-xs font-black uppercase tracking-[0.2em] text-[#9a7b55]">
          Page content is not published yet
        </p>
        <h2 className="mx-auto mt-3 max-w-2xl text-2xl font-semibold tracking-[-0.03em] text-slate-950 sm:text-3xl">
          This page is ready for your store content
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-slate-600">
          The layout is available, but the CMS content for this page has not been added or published
          yet. You can continue shopping while the store team completes it.
        </p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/products"
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#17120f] px-6 text-sm font-black text-white shadow-lg shadow-[#17120f]/10 transition hover:bg-[#2a211c] focus:outline-none focus:ring-4 focus:ring-[#17120f]/15"
          >
            Browse products
          </Link>
          <Link
            href="/contact"
            className="inline-flex min-h-12 items-center justify-center rounded-full border border-[#d8cdbf] bg-white px-6 text-sm font-black text-[#17120f] transition hover:border-[#17120f] focus:outline-none focus:ring-4 focus:ring-[#17120f]/10"
          >
            Contact store
          </Link>
        </div>
      </div>
    </div>
  );
}
