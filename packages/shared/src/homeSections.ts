/** Home page sections the storefront shows by itself, so that a new store is never empty. */
export type StandardHomeSection = "category_grid" | "product_grid" | "reviews" | "newsletter";

/** Where the automatic sections stand between the owner's own ones. Reviews and newsletter close the page. */
export const standardHomeSectionPlace: Record<StandardHomeSection, number> = { category_grid: 20, product_grid: 30, reviews: 999, newsletter: 1000 };

type HomeContent = {
  /** Every section type the owner has saved for the home page, hidden ones included. */
  savedTypes: readonly string[];
  categoriesWithPhoto: number;
  products: number;
  reviews: number;
};

/**
 * A section stops being automatic as soon as the owner saves one of that type. A hidden section
 * counts as saved: hiding the newsletter must not bring the standard one back.
 */
export const standardHomeSections = ({ savedTypes, categoriesWithPhoto, products, reviews }: HomeContent): StandardHomeSection[] => {
  const saved = (...types: string[]) => types.some((type) => savedTypes.includes(type));
  const sections: StandardHomeSection[] = [];

  // Only for a home page without any shopping section yet; later it is the owner's design. One lone tile looks unfinished.
  if (!saved("category_grid", "collection_grid", "product_grid") && categoriesWithPhoto >= 2) sections.push("category_grid");
  if (!saved("product_grid") && products > 0) sections.push("product_grid");
  if (!saved("reviews") && reviews > 0) sections.push("reviews");
  if (!saved("newsletter")) sections.push("newsletter");

  return sections;
};
