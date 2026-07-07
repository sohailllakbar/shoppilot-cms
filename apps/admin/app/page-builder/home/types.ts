export type PageSectionType = "hero" | "collection_grid" | "category_grid" | "product_grid" | "banner" | "content" | "reviews" | "faqs" | "newsletter";
export type PageSectionDataSource = "manual" | "featured_products" | "latest_products" | "sale_products" | "category_products" | "collections" | "categories" | "reviews" | "faqs";
export type PageSectionLayout = "grid" | "carousel" | "split" | "full_bleed" | "compact";

export type PageSection = {
  _id: string;
  pageKey: string;
  type: PageSectionType;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  buttonText: string;
  buttonLink: string;
  dataSource: PageSectionDataSource;
  linkedCategory: string | null;
  linkedProducts: string[];
  linkedBanner: string | null;
  layout: PageSectionLayout;
  sortOrder: number;
  isActive: boolean;
  settings: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};

export type PageSectionListResponse = {
  sections: PageSection[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type PageSectionDetailResponse = {
  section: PageSection;
};
