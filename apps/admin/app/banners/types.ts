export type BannerType = "hero" | "promotional" | "sale" | "category" | "announcement" | "cta";

export type BannerPosition =
  | "homepage_hero"
  | "homepage_top"
  | "homepage_middle"
  | "homepage_bottom"
  | "category_page"
  | "product_page"
  | "global_top"
  | "global_bottom";

export type BannerRelation = {
  _id: string;
  name: string;
  slug: string;
  image?: string;
  images?: string[];
  price?: number;
  discountPrice?: number | null;
  isActive?: boolean;
};

export type Banner = {
  _id: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  imagePublicId: string;
  mobileImage: string;
  mobileImagePublicId: string;
  buttonText: string;
  buttonLink: string;
  secondaryButtonText: string;
  secondaryButtonLink: string;
  type: BannerType;
  position: BannerPosition;
  page: string;
  linkedProduct: string | BannerRelation | null;
  linkedCategory: string | BannerRelation | null;
  isActive: boolean;
  sortOrder: number;
  startDate: string | null;
  endDate: string | null;
  textColor: string;
  backgroundColor: string;
  overlayColor: string;
  overlayOpacity: number;
  createdAt: string;
  updatedAt: string;
};

export type BannerListResponse = {
  banners: Banner[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type BannerDetailResponse = {
  banner: Banner;
};
