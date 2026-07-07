export type PageStatus = "draft" | "published" | "archived";

export type CmsPage = {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featuredImage: string;
  featuredImagePublicId: string;
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string[];
  ogImage: string;
  ogImagePublicId: string;
  status: PageStatus;
  isFeatured: boolean;
  sortOrder: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PageListResponse = {
  pages: CmsPage[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type PageDetailResponse = {
  page: CmsPage;
};
