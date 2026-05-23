export type Category = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type ProductCategory = string | Pick<Category, "_id" | "name" | "slug">;

export type Product = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  category: ProductCategory;
  price: number;
  discountPrice: number | null;
  images: string[];
  sizes: string[];
  colors: string[];
  stock: number;
  sku: string;
  tags: string[];
  isFeatured: boolean;
  isActive: boolean;
  saleLabel: string;
  metaTitle: string;
  metaDescription: string;
  createdAt: string;
  updatedAt: string;
};

export type ProductListResponse = {
  items: Product[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type ProductDetailResponse = {
  product: Product;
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
