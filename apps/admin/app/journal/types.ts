import type { PickedProduct } from "../components/ProductPicker";

export type ArticleStatus = "draft" | "published";

/** An article as the lists have it. */
export type ArticleCard = { _id: string; title: string; slug: string; excerpt: string; photo: string; topic: string; author: string; publishedAt: string | null; minutes: number; status: ArticleStatus };
export type Article = ArticleCard & { content: string; products: PickedProduct[]; metaTitle: string; metaDescription: string; ogImage: string };

export type ArticleListResponse = { articles: ArticleCard[]; topics: string[]; pagination: { page: number; limit: number; total: number; totalPages: number } };
export type ArticleDetailResponse = { article: Article };
