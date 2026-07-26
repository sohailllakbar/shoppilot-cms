export type Category = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  isActive: boolean;
  sortOrder: number;
  productCount?: number;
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
