import { fetchStorefrontApi } from "../../lib/storefront";

export type FAQ = {
  _id: string;
  question: string;
  answer: string;
  slug: string;
  category: string;
  tags: string[];
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
};

export type FaqsSearchParams = {
  category?: string;
  featured?: string;
  q?: string;
};

export type FaqsLoaderData = {
  params: FaqsSearchParams;
  faqs: FAQ[];
};

export async function faqsLoader({ request }: { request: Request }): Promise<FaqsLoaderData> {
  const url = new URL(request.url);
  const params = Object.fromEntries(url.searchParams) as FaqsSearchParams;
  const query = new URLSearchParams({ limit: "100" });
  if (params.category) query.set("category", params.category);
  if (params.featured === "true") query.set("isFeatured", "true");
  const data = await fetchStorefrontApi<{ faqs?: FAQ[]; items?: FAQ[] }>(`/api/faqs/active?${query.toString()}`, {});
  const allFaqs = data.faqs ?? data.items ?? [];
  const search = (params.q || "").trim().toLowerCase();
  const faqs = search ? allFaqs.filter((faq) => [faq.question, faq.answer, faq.category, ...faq.tags].some((value) => value.toLowerCase().includes(search))) : allFaqs;

  return { params, faqs };
}
