import { loadStorefrontApi, type Category } from "../../lib/storefront";

export type CategoryWithPhoto = Category & {
  featuredImage: string;
};

export type CategoriesLoaderData = {
  categories: CategoryWithPhoto[];
};

export async function categoriesLoader(): Promise<CategoriesLoaderData> {
  const { items } = await loadStorefrontApi<{ items: Category[] }>("/api/categories?page=1&limit=100&isActive=true", { items: [] });

  return {
    categories: items.map((category) => ({
      ...category,
      featuredImage: category.coverImage || category.image || ""
    }))
  };
}
