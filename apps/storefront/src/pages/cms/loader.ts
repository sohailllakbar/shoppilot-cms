import { loadStorefrontApi } from "../../lib/storefront";

export type CmsPage = {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featuredImage: string;
  /** Shown when a link to this page is shared. */
  ogImage?: string;
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string[];
  status: "draft" | "published" | "archived";
  isFeatured: boolean;
  publishedAt?: string | null;
  updatedAt?: string;
};

const loadCmsPage = async (slug: string) => {
  const data = await loadStorefrontApi<{ page: CmsPage | null }>(`/api/pages/slug/${encodeURIComponent(slug)}`, {
    page: null
  });
  const page = data.page;
  return page && page.status === "published" ? page : null;
};

export async function cmsPageLoader({ params }: { params: { slug?: string } }): Promise<{ page: CmsPage }> {
  const slug = params.slug ?? "";
  const page = await loadCmsPage(slug);
  if (!page) {
    throw new Response("Not Found", { status: 404 });
  }
  return { page };
}
