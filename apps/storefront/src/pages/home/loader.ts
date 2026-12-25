import { fetchStorefrontApi, loadStorefrontApi } from "../../lib/storefront";
import type { PublicHero } from "../../components/HeroSection";
import type { Category, Collection, Product } from "../../lib/storefront";

export type Settings = {
  storeName: string;
  storeTagline: string;
  storeDescription: string;
  storeEmail: string;
  supportEmail: string;
  storePhone: string;
  storeAddress: string;
  logo: string;
  headerLogoEnabled: boolean;
  headerStoreNameEnabled: boolean;
  headerSearchEnabled: boolean;
  headerAccountEnabled: boolean;
  headerWishlistEnabled: boolean;
  headerCartEnabled: boolean;
  headerCartLabel: string;
  primaryColor: string;
  secondaryColor: string;
  currency: string;
  currencySymbol: string;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  cashOnDeliveryEnabled: boolean;
  bankTransferEnabled?: boolean;
  bankTransferDetails?: string;
  copyrightText: string;
};

export type SettingsResponse = {
  settings: Settings;
};

export type Banner = {
  _id: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  mobileImage: string;
  buttonText: string;
  buttonLink: string;
  secondaryButtonText: string;
  secondaryButtonLink: string;
  textColor: string;
  backgroundColor: string;
  overlayColor: string;
  overlayOpacity: number;
};

export type Testimonial = {
  _id: string;
  customerName?: string | null;
  rating: number;
  title?: string | null;
  comment?: string | null;
  images?: string[] | null;
  product?: string | Pick<Product, "_id" | "name" | "slug" | "images"> | null;
};

export type PageSection = {
  _id: string;
  type: "hero" | "collection_grid" | "category_grid" | "product_grid" | "banner" | "content" | "reviews" | "faqs" | "newsletter";
  title: string;
  subtitle: string;
  description: string;
  image: string;
  buttonText: string;
  buttonLink: string;
  dataSource: "manual" | "featured_products" | "latest_products" | "sale_products" | "category_products" | "collections" | "categories" | "reviews" | "faqs";
  linkedCategory: Category | string | null;
  linkedProducts: Product[];
  linkedBanner: Banner | null;
  layout: "grid" | "carousel" | "split" | "full_bleed" | "compact";
  sortOrder: number;
  isActive: boolean;
  settings?: {
    titleDisplayMode?: "hidden" | "always" | "hover";
    desktopColumns?: "2" | "3" | "4" | "5";
    mobileColumns?: "1" | "2";
    aspectRatio?: "4/5" | "3/4" | "1/1" | "4/3";
    overlayStrength?: "light" | "medium" | "dark";
    showButton?: boolean;
    showDescription?: boolean;
    cardDensity?: "editorial" | "standard" | "compact";
    showQuickAdd?: boolean;
    showWishlist?: boolean;
    showStock?: boolean;
    animateCards?: boolean;
    rowLayout?: "carousel" | "grid";
    animationSpeed?: "slow" | "normal" | "fast";
    carouselDirection?: "left" | "right";
    carouselRows?: "1" | "2" | "3";
    productsPerRow?: "6" | "8" | "10" | "12";
    imageFit?: "cover" | "contain";
    imageFocalPoint?: "center" | "top" | "bottom" | "left" | "right";
    headingAlign?: "left" | "center";
    gridGap?: "compact" | "normal" | "spacious";
    borderRadius?: "small" | "medium" | "large";
    sectionWidth?: "full" | "wide" | "contained";
    cardStyle?: "editorial" | "boutique" | "minimal";
    preset?: "sale" | "collection" | "seasonal" | "shipping" | "image_only";
    headline?: string;
    mobileImage?: string;
    imageAlt?: string;
    secondaryButtonText?: string;
    secondaryButtonLink?: string;
    bannerLayout?: "overlay" | "split" | "centered" | "minimal";
    bannerHeight?: "compact" | "standard" | "tall";
    textPosition?: "left" | "center" | "right";
    textColorMode?: "light" | "dark";
    buttonStyle?: "solid" | "outline" | "minimal";
    openInNewTab?: boolean;
    testimonialLayout?: "cards" | "editorial" | "compact";
    testimonialLimit?: number;
    testimonialMotion?: "showcase" | "marquee" | "float" | "static";
    testimonialTone?: "warm" | "light" | "dark";
    testimonialSpeed?: "slow" | "normal" | "fast";
    newsletterLayout?: "editorial" | "split" | "minimal";
    newsletterTone?: "dark" | "light" | "soft";
    incentiveText?: string;
    privacyText?: string;
    emailPlaceholder?: string;
    submitButtonText?: string;
    showIncentive?: boolean;
  };
};

export const fallbackSettings: Settings = {
  storeName: "Store",
  storeTagline: "Products selected for your customers",
  storeDescription: "A configurable storefront for curated products, reliable delivery, and simple checkout.",
  storeEmail: "support@shoppilot.local",
  supportEmail: "support@shoppilot.local",
  storePhone: "",
  storeAddress: "",
  logo: "",
  headerLogoEnabled: true,
  headerStoreNameEnabled: true,
  headerSearchEnabled: true,
  headerAccountEnabled: true,
  headerWishlistEnabled: true,
  headerCartEnabled: true,
  headerCartLabel: "Basket",
  primaryColor: "#111827",
  secondaryColor: "#2563eb",
  currency: "PKR",
  currencySymbol: "PKR",
  deliveryFee: 0,
  freeDeliveryThreshold: 0,
  cashOnDeliveryEnabled: true,
  copyrightText: ""
};

export const fallbackHeroImage = "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1800&q=80";

export type HomeLoaderData = {
  settingsResponse: SettingsResponse;
  bannersData: { banners: Banner[] };
  categoriesData: { items: Category[] };
  collectionsData: { collections: Collection[] };
  productsData: { items: Product[] };
  featuredData: { items: Product[] };
  sectionsData: { sections: PageSection[] };
  heroData: { hero: PublicHero | null };
  testimonialsData: { reviews: Testimonial[] };
};

export async function homeLoader(): Promise<HomeLoaderData> {
  const [settingsResponse, bannersData, categoriesData, collectionsData, productsData, featuredData, sectionsData, heroData, testimonialsData] = await Promise.all([
    fetchStorefrontApi<SettingsResponse>("/api/settings", { settings: fallbackSettings }),
    fetchStorefrontApi<{ banners: Banner[] }>("/api/banners/active?position=homepage_hero", { banners: [] }),
    fetchStorefrontApi<{ items: Category[] }>("/api/categories?page=1&limit=8", { items: [] }),
    fetchStorefrontApi<{ collections: Collection[] }>("/api/collections?page=1&limit=8&isActive=true", { collections: [] }),
    loadStorefrontApi<{ items: Product[] }>("/api/products?page=1&limit=40&isActive=true", { items: [] }),
    fetchStorefrontApi<{ items: Product[] }>("/api/products?page=1&limit=40&isActive=true&isFeatured=true", { items: [] }),
    loadStorefrontApi<{ sections: PageSection[] }>("/api/page-sections/active?pageKey=home", { sections: [] }),
    fetchStorefrontApi<{ hero: PublicHero | null }>("/api/cms/public/pages/home/sections/hero", { hero: null }),
    fetchStorefrontApi<{ reviews: Testimonial[] }>("/api/reviews/testimonials?limit=6", { reviews: [] })
  ]);

  return { settingsResponse, bannersData, categoriesData, collectionsData, productsData, featuredData, sectionsData, heroData, testimonialsData };
}
