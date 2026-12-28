import type { JournalArticle } from "@shoppilot/shared";
import { journalListPath } from "../../lib/journal";
import { fetchStorefrontApi, loadStorefrontApi, type Pagination, type Product } from "../../lib/storefront";

const loadTimeZone = () => fetchStorefrontApi<{ settings?: { timezone?: string } }>("/api/settings", {}).then(({ settings }) => settings?.timezone);

export type JournalLoaderData = { articles: JournalArticle[]; topics: string[]; pagination: Pagination; topic: string; timeZone?: string };

export async function journalLoader({ request }: { request: Request }): Promise<JournalLoaderData> {
  const { search, searchParams } = new URL(request.url);
  const [list, timeZone] = await Promise.all([
    loadStorefrontApi<Pick<JournalLoaderData, "articles" | "topics" | "pagination">>(journalListPath(search), { articles: [], topics: [], pagination: { page: 1, limit: 1, total: 0, totalPages: 1 } }),
    loadTimeZone()
  ]);
  return { ...list, topic: searchParams.get("topic")?.trim() ?? "", timeZone };
}

export type FullArticle = JournalArticle & { content: string; products: Product[]; metaTitle?: string; metaDescription?: string; ogImage?: string };
export type ArticleLoaderData = { article: FullArticle; more: JournalArticle[]; timeZone?: string };

export async function articleLoader({ params }: { params: { slug?: string } }): Promise<ArticleLoaderData> {
  const [{ article, more = [] }, timeZone] = await Promise.all([
    loadStorefrontApi<{ article: FullArticle | null; more?: JournalArticle[] }>(`/api/articles/slug/${encodeURIComponent(params.slug ?? "")}`, { article: null }),
    loadTimeZone()
  ]);
  if (!article) throw new Response("Not Found", { status: 404 });
  return { article, more, timeZone };
}
