export type CollectionSourceType = "manual" | "category" | "tag" | "sale" | "latest" | "featured";
export type CollectionLayout = "grid" | "editorial" | "compact";
export type CollectionBannerPosition = "top" | "inline" | "hidden";

export type Collection = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  /** Its own photo, or a photo of one of its products. Only in lists. */
  coverImage?: string;
  /** How many products shoppers find in it now. Only in lists. */
  productCount?: number;
  mobileImage: string;
  sourceType: CollectionSourceType;
  linkedCategory: string | { _id: string; name: string; slug: string } | null;
  linkedProducts: string[];
  productTags: string[];
  filterCategories: string[];
  filterSizes: string[];
  filterColors: string[];
  minPrice: number | null;
  maxPrice: number | null;
  inStockOnly: boolean;
  isActive: boolean;
  sortOrder: number;
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string[];
  ogImage: string;
  layout: CollectionLayout;
  productsPerRow: number;
  showFilters: boolean;
  showSorting: boolean;
  bannerPosition: CollectionBannerPosition;
  createdAt: string;
  updatedAt: string;
};

export type CollectionListResponse = {
  collections: Collection[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type CollectionDetailResponse = {
  collection: Collection;
};
