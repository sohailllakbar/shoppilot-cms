import { fallbackImage, loadStorefrontApi, type Category } from "../../lib/storefront";

export type CategoryWithCount = Category & {
  productCount: number;
  featuredImage: string;
};

export type CategoriesLoaderData = {
  categories: CategoryWithCount[];
};

export async function categoriesLoader(): Promise<CategoriesLoaderData> {
  const { items } = await loadStorefrontApi<{ items: Category[] }>("/api/categories?page=1&limit=100&isActive=true", { items: [] });

  return {
    categories: items.map((category) => ({
      ...category,
      productCount: category.liveProductCount ?? 0,
      featuredImage: category.coverImage || category.image || fallbackImage
    }))
  };
}
