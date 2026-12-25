import type { SizeChart } from "@shoppilot/shared";

export type Category = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  isActive: boolean;
  sortOrder: number;
  productCount?: number;
  /** Lists only say whether there is a chart; a single category brings the chart itself. */
  hasSizeChart?: boolean;
  sizeChart?: SizeChart | null;
  createdAt: string;
  updatedAt: string;
};

export type CategoryListResponse = {
  items: Category[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type CategoryDetailResponse = {
  category: Category;
};

export type CategorySummaryResponse = {
  totalCategories: number;
  activeCategories: number;
  inactiveCategories: number;
};
