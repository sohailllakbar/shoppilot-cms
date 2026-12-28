export type PageSectionType = "hero" | "collection_grid" | "category_grid" | "product_grid" | "banner" | "content" | "reviews" | "faqs" | "newsletter" | "shop_look" | "product_tabs" | "shop_videos" | "promise_line" | "need_links" | "before_after" | "story" | "journal";
export type PageSectionDataSource = "manual" | "featured_products" | "latest_products" | "sale_products" | "category_products" | "collections" | "categories" | "reviews" | "faqs";
export type PageSectionLayout = "grid" | "carousel" | "split" | "full_bleed" | "compact";

/** A banner saved long ago, whose picture and words an older section can still show. */
type BorrowedBanner = Partial<Record<"title" | "subtitle" | "description" | "image" | "mobileImage" | "buttonText" | "buttonLink" | "secondaryButtonText" | "secondaryButtonLink", string>>;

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
  linkedBanner: string | BorrowedBanner | null;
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
