import { fetchStorefrontApi, loadStorefrontApi } from "../../lib/storefront";
import { fallbackImage, productImage, type Category, type ProductListResponse } from "../../lib/storefront";

export type CategoryWithCount = Category & {
  productCount: number;
  featuredImage: string;
};

export type CategoriesLoaderData = {
  categories: CategoryWithCount[];
};

export async function categoriesLoader(): Promise<CategoriesLoaderData> {
  const [categoriesData, productsData] = await Promise.all([
    loadStorefrontApi<{ items: Category[] }>("/api/categories?page=1&limit=100&isActive=true", { items: [] }),
    fetchStorefrontApi<ProductListResponse>("/api/products?page=1&limit=100&isActive=true", {
      items: [],
      pagination: { page: 1, limit: 100, total: 0, totalPages: 1 }
    })
  ]);

  const categories: CategoryWithCount[] = categoriesData.items
    .filter((category) => category.isActive !== false)
    .map((category) => {
      const categoryProducts = productsData.items.filter((product) => {
        const productCategory = product.category;
        const categoryId = typeof productCategory === "string" ? productCategory : productCategory?._id;
        const categorySlug = typeof productCategory === "string" ? "" : productCategory?.slug;
        return categoryId === category._id || categorySlug === category.slug;
      });

      return {
        ...category,
        productCount: categoryProducts.length,
        featuredImage: category.image || (categoryProducts[0] ? productImage(categoryProducts[0]) : fallbackImage)
      };
    });

  return { categories };
}
